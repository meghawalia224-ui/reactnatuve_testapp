const { createWorker, todayBounds } = require('../src/services/syncService');
function setup() {
  const row = { id: 'a', attempts: 0, due: 0, synced: 0 };
  const queue = {
    next: async now => (!row.synced && now >= row.due ? row : null),
    complete: async () => {
      row.synced = 1;
    },
    fail: async (id, attempts, due, error) =>
      Object.assign(row, { attempts, due, error }),
  };
  const send = jest.fn().mockResolvedValue(undefined);
  const state = { online: true };
  const start = () => createWorker(queue, send, () => state.online, jest.fn());
  return { row, queue, send, state, start, run: start() };
}
beforeEach(() => jest.useFakeTimers().setSystemTime(10000));
afterEach(() => jest.useRealTimers());
test('offline work waits for connectivity, then syncs once', async () => {
  const { state, send, run, row } = setup();
  state.online = false;
  await run();
  expect(send).not.toHaveBeenCalled();
  expect(row.synced).toBe(0);
  state.online = true;
  await run();
  await run();
  expect(send).toHaveBeenCalledTimes(1);
  expect(row.synced).toBe(1);
});
test('backoff survives worker recreation and caps at a minute', async () => {
  const { start, send, row } = setup();
  send.mockRejectedValue(new Error('timeout'));
  for (const delay of [5, 15, 30, 60, 60]) {
    await start()();
    expect(row.due).toBe(Date.now() + delay * 1000);
    expect(row.error).toBe('timeout');
    jest.advanceTimersByTime(delay * 1000 - 1);
    const calls = send.mock.calls.length;
    await start()();
    expect(send).toHaveBeenCalledTimes(calls);
    jest.advanceTimersByTime(1);
  }
  send.mockResolvedValue(undefined);
  await start()();
  expect(row.synced).toBe(1);
});
test('overlapping triggers share one upload', async () => {
  const { send, run } = setup();
  await Promise.all([run(), run(), run()]);
  expect(send).toHaveBeenCalledTimes(1);
});
test('lost acknowledgement replays the same ID after restart', async () => {
  const { queue, send, start, row } = setup();
  const receipts = new Set();
  send.mockImplementation(async v => {
    receipts.add(v.id);
  });
  const complete = queue.complete;
  queue.complete = () => {
    throw new Error('interrupted');
  };
  await expect(start()()).rejects.toThrow('interrupted');
  queue.complete = complete;
  await start()();
  expect(send).toHaveBeenCalledTimes(2);
  expect([...receipts]).toEqual(['a']);
  expect(row.synced).toBe(1);
});
test('today ends at the next local midnight', () => {
  expect(todayBounds(new Date(2026, 11, 31, 23, 59))).toEqual([
    +new Date(2026, 11, 31),
    +new Date(2027, 0, 1),
  ]);
});

test('a failed visit does not block a later visit', async () => {
  const pending = new Set(['a', 'b']);
  const sent = [];
  const queue = {
    next: async () => {
      const [id] = pending;
      return id ? { id, attempts: 0 } : null;
    },
    fail: async id => pending.delete(id),
    complete: async id => {
      sent.push(id);
      pending.delete(id);
    },
  };
  const send = jest
    .fn()
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValue(null);
  await createWorker(queue, send, () => true, jest.fn())();
  expect(sent).toEqual(['b']);
});

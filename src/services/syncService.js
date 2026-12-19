export const outcomes = [
  'Order placed',
  'Follow-up needed',
  'Not interested',
  'Shop closed',
];
export function createWorker(queue, send, enabled, show) {
  let running = false;
  return async function drain() {
    if (running) return;
    running = true;
    try {
      while (enabled()) {
        const row = await queue.next(Date.now());
        if (!row || !enabled()) break;
        show(row.id);
        try {
          await send(row);
        } catch (e) {
          const delay = [5, 15, 30, 60][Math.min(row.attempts, 3)];
          await queue.fail(
            row.id,
            row.attempts + 1,
            Date.now() + delay * 1000,
            e instanceof Error ? e.message : 'Sync failed',
          );
          continue;
        }
        // A local commit failure leaves the same ID eligible for safe replay.
        await queue.complete(row.id);
      }
    } finally {
      running = false;
      show(null);
    }
  };
}
export function todayBounds(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start.getTime(), end.getTime()];
}

// Set to 2 to test retries without a backend.
const simulatedFailures = 0;

export async function mockSend(row, connected, recordReceipt) {
  await new Promise(resolve => setTimeout(resolve, 850));
  if (!connected()) throw new Error('Disconnected');
  if (row.attempts < simulatedFailures) throw new Error('Simulated failure');
  await recordReceipt(row);
}

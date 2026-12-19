import SQLite from 'react-native-sqlite-storage';
import uuid from 'react-native-uuid';
import { todayBounds } from '../services/syncService';

SQLite.enablePromise(true);
let database;

export async function initializeDatabase() {
  if (!database) {
    database = await SQLite.openDatabase({
      name: 'fieldlog.db',
      location: 'default',
    });
  }
  await database.executeSql(`CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY, shop TEXT NOT NULL, outcome TEXT NOT NULL,
    note TEXT NOT NULL, created INTEGER NOT NULL, attempts INTEGER DEFAULT 0,
    due INTEGER DEFAULT 0, error TEXT, synced INTEGER DEFAULT 0
  )`);
  await database.executeSql(
    'CREATE INDEX IF NOT EXISTS outstanding ON visits(synced,due)',
  );
  await database.executeSql(
    'CREATE INDEX IF NOT EXISTS byDate ON visits(created)',
  );
  await database.executeSql(
    'CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY, payload TEXT NOT NULL)',
  );
}

async function query(sql, params = []) {
  const [result] = await database.executeSql(sql, params);
  return result.rows.raw();
}

export async function save({ shop, outcome, note }) {
  await database.executeSql(
    'INSERT INTO visits(id,shop,outcome,note,created) VALUES(?,?,?,?,?)',
    [uuid.v4(), shop, outcome, note, Date.now()],
  );
}

export async function snapshot() {
  const rows = await query(
    'SELECT * FROM visits WHERE created>=? AND created<? ORDER BY created DESC,rowid DESC',
    todayBounds(),
  );
  const [count] = await query(
    'SELECT count(*) AS pending FROM visits WHERE synced=0',
  );
  return { rows, pending: count.pending };
}

export const queue = {
  async next(now) {
    const [visit] = await query(
      'SELECT * FROM visits WHERE synced=0 AND due<=? ORDER BY created LIMIT 1',
      [now],
    );
    return visit;
  },
  complete(id) {
    return database.executeSql(
      'UPDATE visits SET synced=1,error=NULL WHERE id=?',
      [id],
    );
  },
  fail(id, count, due, error) {
    return database.executeSql(
      'UPDATE visits SET attempts=?,due=?,error=? WHERE id=?',
      [count, due, error, id],
    );
  },
};

export function retry() {
  return database.executeSql(
    'UPDATE visits SET due=0 WHERE synced=0 AND due>0',
  );
}

export async function nextDue() {
  const [row] = await query(
    'SELECT due FROM visits WHERE synced=0 ORDER BY due LIMIT 1',
  );
  return row?.due;
}

export function recordReceipt({ id, shop, note, outcome, created }) {
  return database.executeSql('INSERT OR IGNORE INTO receipts VALUES(?,?)', [
    id,
    JSON.stringify({ shop, note, outcome, created }),
  ]);
}

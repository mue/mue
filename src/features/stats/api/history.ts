import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type StatsEvent = {
  type: string;
  name: string;
  timestamp: number;
};

interface StatsDB extends DBSchema {
  events: { key: number; value: StatsEvent; indexes: { timestamp: number } };
}

const KEPT_YEARS = 2;

let connection: Promise<IDBPDatabase<StatsDB>> | undefined;

function open() {
  connection ??= openDB<StatsDB>('MueStats', 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('events', { autoIncrement: true }).createIndex(
          'timestamp',
          'timestamp',
        );
      } else {
        (db as unknown as IDBPDatabase).deleteObjectStore('sessions');
      }
    },
    terminated() {
      connection = undefined;
    },
  }).catch((error) => {
    connection = undefined;
    throw error;
  });

  return connection;
}

const oldest = (now: number) => {
  const date = new Date(now);

  return date.setFullYear(date.getFullYear() - KEPT_YEARS);
};

export async function logEvent(event: StatsEvent) {
  const transaction = (await open()).transaction('events', 'readwrite');
  const { store } = transaction;

  const outdated = await store
    .index('timestamp')
    .getAllKeys(IDBKeyRange.upperBound(oldest(event.timestamp), true));

  await Promise.all([
    ...outdated.map((key) => store.delete(key)),
    store.add(event),
    transaction.done,
  ]);
}

export async function getEvents(from = 0, to = Number.MAX_SAFE_INTEGER) {
  return (await open()).getAllFromIndex('events', 'timestamp', IDBKeyRange.bound(from, to));
}

export async function clearEventLog() {
  await (await open()).clear('events');
}

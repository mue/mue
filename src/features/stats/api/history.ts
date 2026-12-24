import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type StatsEvent = {
  type: string;
  name: string;
  timestamp: number;
};

interface StatsDB extends DBSchema {
  events: { key: number; value: StatsEvent; indexes: { timestamp: number } };
}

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

export async function logEvent(event: StatsEvent) {
  await (await open()).add('events', event);
}

export async function getEvents(from = 0, to = Number.MAX_SAFE_INTEGER) {
  return (await open()).getAllFromIndex('events', 'timestamp', IDBKeyRange.bound(from, to));
}

export async function clearEventLog() {
  await (await open()).clear('events');
}

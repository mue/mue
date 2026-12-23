import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type StatsEvent = {
  type: string;
  name: string;
  timestamp: number;
  xp: number;
  tabId: string;
};

export type Session = {
  tabId: string;
  startTime: number;
  endTime: number;
  duration: number;
  eventCount: number;
  totalXp: number;
};

interface StatsDB extends DBSchema {
  events: { key: number; value: StatsEvent; indexes: { timestamp: number } };
  sessions: { key: string; value: Session };
}

let connection: Promise<IDBPDatabase<StatsDB>> | undefined;

function open() {
  connection ??= openDB<StatsDB>('MueStats', 1, {
    upgrade(db) {
      db.createObjectStore('events', { autoIncrement: true }).createIndex('timestamp', 'timestamp');
      db.createObjectStore('sessions', { keyPath: 'tabId' });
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
  const db = await open();
  const { store, done } = db.transaction('sessions', 'readwrite');
  const existing = await store.get(event.tabId);
  const startTime = existing?.startTime ?? event.timestamp;

  await store.put({
    tabId: event.tabId,
    startTime,
    endTime: event.timestamp,
    duration: event.timestamp - startTime,
    eventCount: (existing?.eventCount ?? 0) + 1,
    totalXp: (existing?.totalXp ?? 0) + event.xp,
  });

  await done;
  await db.add('events', event);
}

export async function getEvents(from = 0, to = Number.MAX_SAFE_INTEGER) {
  return (await open()).getAllFromIndex('events', 'timestamp', IDBKeyRange.bound(from, to));
}

export async function getSessions() {
  return (await open()).getAll('sessions');
}

export async function clearEventLog() {
  const db = await open();

  await Promise.all([db.clear('events'), db.clear('sessions')]);
}

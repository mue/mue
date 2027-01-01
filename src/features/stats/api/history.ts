import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type EventDetail = Record<string, string | number | undefined>;

export type StatsEvent = {
  type: string;
  name: string;
  timestamp: number;
  detail?: EventDetail;
};

interface StatsDB extends DBSchema {
  events: {
    key: number;
    value: StatsEvent;
    indexes: { timestamp: number; kind: [string, string, number] };
  };
}

const KEPT_MONTHS = 14;

let connection: Promise<IDBPDatabase<StatsDB>> | undefined;

function open() {
  connection ??= openDB<StatsDB>('MueStats', 3, {
    upgrade(db, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        db.createObjectStore('events', { autoIncrement: true }).createIndex(
          'timestamp',
          'timestamp',
        );
      } else if (oldVersion < 2) {
        (db as unknown as IDBPDatabase).deleteObjectStore('sessions');
      }

      transaction.objectStore('events').createIndex('kind', ['type', 'name', 'timestamp']);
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

  return date.setMonth(date.getMonth() - KEPT_MONTHS);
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

export async function countEvents(type: string, name: string, edges: number[]) {
  const { store } = (await open()).transaction('events');
  const index = store.index('kind');

  return Promise.all(
    edges.slice(0, -1).map((start, position) => {
      const end = edges[position + 1]!;

      return index.count(IDBKeyRange.bound([type, name, start], [type, name, end], false, true));
    }),
  );
}

const identity = ({ type, name, timestamp }: StatsEvent) => `${type} ${name} ${timestamp}`;

const isEvent = (value: unknown): value is StatsEvent => {
  const event = value as StatsEvent | null;

  return (
    typeof event?.type === 'string' &&
    typeof event.name === 'string' &&
    Number.isFinite(event.timestamp)
  );
};

export async function addEvents(events: unknown[]) {
  const transaction = (await open()).transaction('events', 'readwrite');
  const { store } = transaction;

  const known = new Set((await store.getAll()).map(identity));
  const missing = events.filter(isEvent).filter((event) => !known.has(identity(event)));

  const added = await Promise.all(missing.map((event) => store.add(event)));

  await transaction.done;
  return added;
}

export async function removeEvents(keys: number[]) {
  const transaction = (await open()).transaction('events', 'readwrite');

  await Promise.all([...keys.map((key) => transaction.store.delete(key)), transaction.done]);
}

export async function clearEventLog() {
  await (await open()).clear('events');
}

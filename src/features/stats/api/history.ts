import { type DBSchema, type IDBPDatabase, openDB } from 'idb';

export type EventDetail = Record<string, string | number | undefined>;

export type StatsEvent = {
  type: string;
  name: string;
  timestamp: number;
  detail?: EventDetail;
};

type StoredEvent = StatsEvent & { about?: string };

type StoredDetail = { detail: EventDetail; used: number };

interface StatsDB extends DBSchema {
  events: {
    key: number;
    value: StoredEvent;
    indexes: { timestamp: number; kind: [string, string, number] };
  };
  details: { key: string; value: StoredDetail; indexes: { used: number } };
}

const KEPT_MONTHS = 14;

let connection: Promise<IDBPDatabase<StatsDB>> | undefined;

function open() {
  connection ??= openDB<StatsDB>('MueStats', 4, {
    upgrade(db, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        db.createObjectStore('events', { autoIncrement: true }).createIndex(
          'timestamp',
          'timestamp',
        );
      } else if (oldVersion < 2) {
        (db as unknown as IDBPDatabase).deleteObjectStore('sessions');
      }

      if (oldVersion < 3) {
        transaction.objectStore('events').createIndex('kind', ['type', 'name', 'timestamp']);
      }

      db.createObjectStore('details').createIndex('used', 'used');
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

function fingerprint(text: string) {
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;

  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);

    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }

  first =
    Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
  second =
    Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);

  return `${(second >>> 0).toString(36)}-${(first >>> 0).toString(36)}`;
}

function apart({ detail, ...event }: StatsEvent): { event: StoredEvent; detail?: EventDetail } {
  if (!detail) {
    return { event };
  }

  return { event: { ...event, about: fingerprint(JSON.stringify(detail)) }, detail };
}

async function writing() {
  return (await open()).transaction(['events', 'details'], 'readwrite');
}

export async function logEvent(logged: StatsEvent) {
  const transaction = await writing();
  const events = transaction.objectStore('events');
  const details = transaction.objectStore('details');

  const { event, detail } = apart(logged);
  const expired = IDBKeyRange.upperBound(oldest(event.timestamp), true);

  const outdated = await events.index('timestamp').getAllKeys(expired);
  const unused = await details.index('used').getAllKeys(expired);

  await Promise.all([
    ...outdated.map((key) => events.delete(key)),
    ...unused.map((key) => details.delete(key)),
    detail && details.put({ detail, used: event.timestamp }, event.about),
    events.add(event),
    transaction.done,
  ]);
}

export async function exportEvents(from = 0, to = Number.MAX_SAFE_INTEGER) {
  const transaction = (await open()).transaction(['events', 'details']);
  const range = IDBKeyRange.bound(from, to);

  const events = await transaction.objectStore('events').index('timestamp').getAll(range);
  const details: Record<string, EventDetail> = {};

  let cursor = await transaction.objectStore('details').openCursor();

  while (cursor) {
    details[cursor.key] = cursor.value.detail;
    cursor = await cursor.continue();
  }

  return { events, details };
}

export async function getEvents(from = 0, to = Number.MAX_SAFE_INTEGER): Promise<StatsEvent[]> {
  const { events, details } = await exportEvents(from, to);

  return events.map(({ about, ...event }) => {
    return about ? { ...event, detail: details[about] } : event;
  });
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

export async function addEvents(events: unknown[], details: Record<string, EventDetail> = {}) {
  const transaction = await writing();
  const store = transaction.objectStore('events');
  const described = transaction.objectStore('details');

  const known = new Set((await store.getAll()).map(identity));
  const missing = events.filter(isEvent).filter((event) => !known.has(identity(event)));

  const used = new Map<string, StoredDetail>();

  const stored = (missing as StoredEvent[]).map(({ about, ...logged }) => {
    const found = logged.detail ?? (about ? details[about] : undefined);
    const { event, detail } = apart({ ...logged, detail: found });

    if (detail) {
      const latest = Math.max(event.timestamp, used.get(event.about!)?.used ?? 0);

      used.set(event.about!, { detail, used: latest });
    }

    return event;
  });

  for (const [about, entry] of used) {
    const existing = await described.get(about);

    await described.put({ ...entry, used: Math.max(entry.used, existing?.used ?? 0) }, about);
  }

  const added = await Promise.all(stored.map((event) => store.add(event)));

  await transaction.done;
  return added;
}

export async function removeEvents(keys: number[]) {
  const transaction = (await open()).transaction('events', 'readwrite');

  await Promise.all([...keys.map((key) => transaction.store.delete(key)), transaction.done]);
}

export async function clearEventLog() {
  const transaction = await writing();

  await Promise.all([
    transaction.objectStore('events').clear(),
    transaction.objectStore('details').clear(),
    transaction.done,
  ]);
}

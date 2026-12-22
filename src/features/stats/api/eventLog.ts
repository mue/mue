const DB_NAME = 'MueStats';
const DB_VERSION = 1;
const EVENTS = 'events';
const SESSIONS = 'sessions';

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

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

let connection: Promise<IDBDatabase> | undefined;

function open() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore(EVENTS, { autoIncrement: true }).createIndex('timestamp', 'timestamp');
      db.createObjectStore(SESSIONS, { keyPath: 'tabId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      connection = undefined;
      reject(request.error);
    };
  });
  return connection;
}

async function store(name: string, mode: IDBTransactionMode) {
  return (await open()).transaction(name, mode).objectStore(name);
}

export async function logEvent(event: StatsEvent) {
  const sessions = await store(SESSIONS, 'readwrite');
  const existing = (await result(sessions.get(event.tabId))) as Session | undefined;
  const startTime = existing?.startTime ?? event.timestamp;
  const session: Session = {
    tabId: event.tabId,
    startTime,
    endTime: event.timestamp,
    duration: event.timestamp - startTime,
    eventCount: (existing?.eventCount ?? 0) + 1,
    totalXp: (existing?.totalXp ?? 0) + event.xp,
  };
  await result(sessions.put(session));
  await result((await store(EVENTS, 'readwrite')).add(event));
}

export async function getEvents(from = 0, to = Number.MAX_SAFE_INTEGER) {
  const index = (await store(EVENTS, 'readonly')).index('timestamp');
  return result(index.getAll(IDBKeyRange.bound(from, to)) as IDBRequest<StatsEvent[]>);
}

export async function getSessions() {
  return result((await store(SESSIONS, 'readonly')).getAll() as IDBRequest<Session[]>);
}

export async function clearEventLog() {
  await Promise.all([
    result((await store(EVENTS, 'readwrite')).clear()),
    result((await store(SESSIONS, 'readwrite')).clear()),
  ]);
}

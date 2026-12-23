import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

const STORE = 'answers';
const MOST_KEPT = 60;

export type Answer = {
  url: string;
  value?: unknown;
  fetched: number;
  tried: number;
  error?: string;
};

interface AnswerDB extends DBSchema {
  [STORE]: { key: string; value: Answer; indexes: { tried: number } };
}

let connection: Promise<IDBPDatabase<AnswerDB>> | undefined;

function open() {
  connection ??= openDB<AnswerDB>('MueWidgetAnswers', 1, {
    upgrade(db) {
      db.createObjectStore(STORE, { keyPath: 'url' }).createIndex('tried', 'tried');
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

export async function readAnswer(url: string) {
  try {
    return await (await open()).get(STORE, url);
  } catch (error) {
    console.debug('Could not read what a widget kept:', error);
    return undefined;
  }
}

export async function keepAnswer(answer: Answer) {
  try {
    const { store, done } = (await open()).transaction(STORE, 'readwrite');

    await store.put(answer);

    const extra = (await store.count()) - MOST_KEPT;
    let oldest = extra > 0 ? await store.index('tried').openCursor() : null;

    for (let left = extra; oldest && left > 0; left -= 1) {
      await oldest.delete();
      oldest = await oldest.continue();
    }

    await done;
  } catch (error) {
    console.debug('Could not keep what a widget loaded:', error);
  }

  return answer;
}

export async function forgetAnswers() {
  try {
    await (await open()).clear(STORE);
  } catch (error) {
    console.debug('Could not clear what widgets loaded:', error);
  }
}

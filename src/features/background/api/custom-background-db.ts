import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

const STORE_NAME = 'backgrounds';

export type Dimensions = { width: number; height: number };
export type CustomBackground = {
  id?: number;
  url: string;
  name?: string;
  uploadDate?: number;
  createdAt?: number;
  updatedAt?: number;
  dimensions?: Dimensions | null;
  fileSize?: number | null;
  folder?: string;
  blurHash?: string | null;
  thumbnail?: string | null;
};

interface BackgroundDB extends DBSchema {
  [STORE_NAME]: { key: number; value: CustomBackground; indexes: { url: string } };
}

let connection: Promise<IDBPDatabase<BackgroundDB>> | undefined;

function open() {
  connection ??= openDB<BackgroundDB>('MueCustomBackgrounds', 1, {
    upgrade(db) {
      db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true }).createIndex(
        'url',
        'url',
      );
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

async function writableStore() {
  return (await open()).transaction(STORE_NAME, 'readwrite').store;
}

export async function getAllBackgroundsWithMetadata(): Promise<CustomBackground[]> {
  try {
    const items = await (await open()).getAll(STORE_NAME);

    return items.map((item) =>
      typeof item.url === 'string' && !item.name
        ? {
            id: item.id,
            url: item.url,
            name: `Image ${item.id}`,
            uploadDate: item.createdAt || Date.now(),
            dimensions: null,
            fileSize: null,
            folder: '',
            blurHash: null,
          }
        : item,
    );
  } catch (error) {
    console.error('Error getting backgrounds from IndexedDB:', error);
    return [];
  }
}

function withDetails(background: CustomBackground | string): CustomBackground {
  return typeof background === 'string'
    ? { url: background, name: 'Image', uploadDate: Date.now(), folder: '' }
    : { ...background, uploadDate: background.uploadDate || Date.now() };
}

export async function addBackground(background: CustomBackground | string) {
  return (await open()).add(STORE_NAME, withDetails(background));
}

export async function updateBackground(index: number, background: CustomBackground | string) {
  const store = await writableStore();
  const item = (await store.getAll())[index];

  if (!item) {
    await addBackground(background);
    return;
  }

  if (typeof background === 'string') {
    item.url = background;
  } else {
    Object.assign(item, background);
  }

  item.updatedAt = Date.now();
  await store.put(item);
}

export async function deleteBackgrounds(ids: number[]) {
  const store = await writableStore();

  await Promise.all(ids.map((id) => store.delete(id)));
}

export async function clearAllBackgrounds() {
  await (await open()).clear(STORE_NAME);
}

export async function getBackgroundCount() {
  return (await open()).count(STORE_NAME);
}

export async function updateBackgroundMetadata(id: number, metadata: Partial<CustomBackground>) {
  const store = await writableStore();
  const item = await store.get(id);

  if (!item) {
    throw new Error('Background not found');
  }

  Object.assign(item, metadata);
  item.updatedAt = Date.now();
  await store.put(item);
}

export async function getBackground(id: number) {
  try {
    return await (await open()).get(STORE_NAME, id);
  } catch (error) {
    console.error('Error getting a background from IndexedDB:', error);
    return undefined;
  }
}

export async function importBackgrounds(urls: string[]) {
  if (!urls.length) {
    return;
  }

  const store = await writableStore();

  if (!(await store.count())) {
    await Promise.all(urls.map((url) => store.add(withDetails(url))));
  }

  await store.transaction.done;
}

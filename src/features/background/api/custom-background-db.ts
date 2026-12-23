import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { getRawSetting, setRawSetting } from '@/lib/settings';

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

export async function getAllBackgrounds() {
  return (await getAllBackgroundsWithMetadata()).map((bg) => bg.url || bg);
}

export async function addBackground(background: CustomBackground | string) {
  const data =
    typeof background === 'string'
      ? { url: background, name: 'Image', uploadDate: Date.now(), folder: '' }
      : { ...background, uploadDate: background.uploadDate || Date.now() };
  return (await open()).add(STORE_NAME, data);
}

export async function updateBackground(index: number, background: CustomBackground | string) {
  const store = await writableStore();
  const item = (await store.getAll())[index];
  if (!item) {
    await addBackground(background);
    return;
  }
  if (typeof background === 'string') item.url = background;
  else Object.assign(item, background);
  item.updatedAt = Date.now();
  await store.put(item);
}

export async function deleteBackground(index: number) {
  const store = await writableStore();
  const item = (await store.getAll())[index];
  if (item) await store.delete(item.id as number);
}

export async function deleteMultipleBackgrounds(indices: number[]) {
  const store = await writableStore();
  const items = await store.getAll();
  const ids = indices.filter((index) => items[index]).map((index) => items[index]!.id as number);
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
  if (!item) throw new Error('Background not found');
  Object.assign(item, metadata);
  item.updatedAt = Date.now();
  await store.put(item);
}

function storedBackgrounds(stored: string) {
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [stored];
  } catch {
    return [stored];
  }
}

export async function migrateFromLocalStorage() {
  try {
    const stored = getRawSetting('customBackground');
    if (!stored || stored === 'null' || stored === '[]') return false;

    const backgrounds = storedBackgrounds(stored).filter(
      (bg): bg is string => typeof bg === 'string' && bg.trim() !== '',
    );
    if (backgrounds.length === 0) return false;
    if ((await getBackgroundCount()) > 0) return false;

    for (const bg of backgrounds) await addBackground(bg);

    console.log(`Migrated ${backgrounds.length} backgrounds from localStorage to IndexedDB`);
    setRawSetting('customBackgroundMigrated', 'true');
    return true;
  } catch (error) {
    console.error('Error migrating backgrounds:', error);
    return false;
  }
}

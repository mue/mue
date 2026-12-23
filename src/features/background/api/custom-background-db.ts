import { getRawSetting, setRawSetting } from '@/lib/settings';
const DB_NAME = 'MueCustomBackgrounds';
const DB_VERSION = 1;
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

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function openDB() {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      store.createIndex('url', 'url', { unique: false });
    }
  };
  return result(request);
}

async function openStore(mode: IDBTransactionMode) {
  return (await openDB()).transaction(STORE_NAME, mode).objectStore(STORE_NAME);
}

const getAll = (store: IDBObjectStore) => result(store.getAll() as IDBRequest<CustomBackground[]>);

export async function getAllBackgroundsWithMetadata(): Promise<CustomBackground[]> {
  try {
    const items = await getAll(await openStore('readonly'));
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
  const store = await openStore('readwrite');
  const data =
    typeof background === 'string'
      ? { url: background, name: 'Image', uploadDate: Date.now(), folder: '' }
      : { ...background, uploadDate: background.uploadDate || Date.now() };
  return result(store.add(data)) as Promise<number>;
}

export async function updateBackground(index: number, background: CustomBackground | string) {
  const store = await openStore('readwrite');
  const item = (await getAll(store))[index];
  if (!item) {
    await addBackground(background);
    return;
  }
  if (typeof background === 'string') item.url = background;
  else Object.assign(item, background);
  item.updatedAt = Date.now();
  await result(store.put(item));
}

export async function deleteBackground(index: number) {
  const store = await openStore('readwrite');
  const item = (await getAll(store))[index];
  if (item) await result(store.delete(item.id as number));
}

export async function deleteMultipleBackgrounds(indices: number[]) {
  const store = await openStore('readwrite');
  const items = await getAll(store);
  const ids = indices.filter((index) => items[index]).map((index) => items[index]!.id as number);
  await Promise.all(ids.map((id) => result(store.delete(id))));
}

export async function clearAllBackgrounds() {
  await result((await openStore('readwrite')).clear());
}

export async function getBackgroundCount() {
  return result((await openStore('readonly')).count());
}

export async function updateBackgroundMetadata(id: number, metadata: Partial<CustomBackground>) {
  const store = await openStore('readwrite');
  const item = (await result(store.get(id))) as CustomBackground | undefined;
  if (!item) throw new Error('Background not found');
  Object.assign(item, metadata);
  item.updatedAt = Date.now();
  await result(store.put(item));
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

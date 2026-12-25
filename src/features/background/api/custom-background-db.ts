import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

import { blobOf, isDataUrl } from '@/utils/data-url';

const STORE_NAME = 'backgrounds';

export type Dimensions = { width: number; height: number };
export type CustomBackground = {
  id?: number;
  url?: string;
  file?: Blob;
  name?: string;
  uploadDate?: number;
  createdAt?: number;
  updatedAt?: number;
  dimensions?: Dimensions | null;
  fileSize?: number | null;
  folder?: string;
  blurHash?: string | null;
  thumbnail?: Blob | string | null;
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

function asFile(background: CustomBackground): CustomBackground {
  const { url, ...rest } = background;

  if (!isDataUrl(url)) {
    return background;
  }

  try {
    const file = blobOf(url);

    return { ...rest, file, fileSize: file.size };
  } catch (error) {
    console.error('Failed to read a stored background:', error);
    return background;
  }
}

let moving: Promise<void> | undefined;

async function moveToFiles(ids: number[]) {
  for (const id of ids) {
    const store = await writableStore();
    const item = await store.get(id);
    const moved = item && asFile(item);

    if (moved && moved !== item) {
      await store.put(moved);
    }

    await store.transaction.done;
  }
}

export const backgroundsMoved = () => moving ?? Promise.resolve();

export async function getAllBackgrounds(): Promise<CustomBackground[]> {
  try {
    const items = await (await open()).getAll(STORE_NAME);
    const old = items.filter(({ url }) => isDataUrl(url)).map(({ id }) => id!);

    if (old.length) {
      moving ??= moveToFiles(old)
        .catch((error) => console.error('Failed to store backgrounds as files:', error))
        .finally(() => (moving = undefined));
    }

    return items.map((item) => {
      return item.name
        ? item
        : { ...item, name: `Image ${item.id}`, uploadDate: item.uploadDate ?? item.createdAt };
    });
  } catch (error) {
    console.error('Error getting backgrounds from IndexedDB:', error);
    return [];
  }
}

function withDetails(background: CustomBackground | string): CustomBackground {
  return asFile(
    typeof background === 'string'
      ? { url: background, name: 'Image', uploadDate: Date.now(), folder: '' }
      : { ...background, uploadDate: background.uploadDate || Date.now() },
  );
}

export async function addBackground(background: CustomBackground | string) {
  return (await open()).add(STORE_NAME, withDetails(background));
}

async function isSameFile(a: Blob, b: Blob) {
  if (a.size !== b.size) {
    return false;
  }

  const [first, second] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map((buffer) => {
    return new Uint8Array(buffer);
  });

  return first!.every((byte, index) => byte === second![index]);
}

async function isStored(background: CustomBackground, stored: CustomBackground[]) {
  const { file, url } = background;

  if (!file) {
    return stored.some((item) => item.url === url);
  }

  for (const item of stored) {
    const known = asFile(item).file;

    if (known && (await isSameFile(file, known))) {
      return true;
    }
  }

  return false;
}

export async function addNewBackgrounds(backgrounds: (CustomBackground | string)[]) {
  const added: number[] = [];

  try {
    await getAllBackgrounds();
    await backgroundsMoved();

    const stored = await getAllBackgrounds();

    for (const given of backgrounds) {
      const background = withDetails(given);

      if (!(await isStored(background, stored))) {
        added.push(await addBackground(background));
        stored.push(background);
      }
    }
  } catch (error) {
    console.error('Failed to add backgrounds:', error);
    return { added, complete: false };
  }

  return { added, complete: true };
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
    const background = await (await open()).get(STORE_NAME, id);

    return background && asFile(background);
  } catch (error) {
    console.error('Error getting a background from IndexedDB:', error);
    return undefined;
  }
}

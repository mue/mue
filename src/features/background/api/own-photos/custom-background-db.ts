import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

import { blobOf, isDataUrl } from '@/utils/files/data-url';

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

type Bytes = { buffer: ArrayBuffer; type: string };

type StoredBackground = Omit<CustomBackground, 'file' | 'thumbnail'> & {
  file?: Blob | Bytes;
  thumbnail?: Blob | Bytes | string | null;
};

interface BackgroundDB extends DBSchema {
  [STORE_NAME]: { key: number; value: StoredBackground; indexes: { url: string } };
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

const fromBytes = <T>(value: T | Bytes) => {
  return typeof value === 'object' && value !== null && 'buffer' in value
    ? new Blob([value.buffer], { type: value.type })
    : value;
};

const toBytes = async <T>(value: T | Blob) => {
  return value instanceof Blob ? { buffer: await value.arrayBuffer(), type: value.type } : value;
};

const read = ({ file, thumbnail, ...details }: StoredBackground): CustomBackground => ({
  ...details,
  ...(file && { file: fromBytes(file) }),
  ...(thumbnail !== undefined && { thumbnail: fromBytes(thumbnail) }),
});

const asBytes = async ({ file, thumbnail, ...details }: CustomBackground) => ({
  ...details,
  ...(file && { file: await toBytes(file) }),
  ...(thumbnail !== undefined && { thumbnail: await toBytes(thumbnail) }),
});

const holdsFiles = ({ file, thumbnail }: CustomBackground) => {
  return file !== undefined || thumbnail instanceof Blob;
};

async function change(id: number, edit: (item: CustomBackground) => CustomBackground) {
  const store = await writableStore();
  const item = await store.get(id);

  if (!item) {
    return false;
  }

  const current = read(item);
  const next = edit(current);

  if (next === current) {
    return true;
  }

  try {
    await Promise.all([store.put(next), store.transaction.done]);
  } catch (error) {
    if (!holdsFiles(next)) {
      throw error;
    }

    const bytes = await asBytes(next);
    const retry = await writableStore();

    if (await retry.getKey(id)) {
      await retry.put(bytes);
    }

    await retry.transaction.done;
  }

  return true;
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
    await change(id, asFile);
  }
}

export const backgroundsMoved = () => moving ?? Promise.resolve();

export async function getAllBackgrounds(): Promise<CustomBackground[]> {
  try {
    const items = (await (await open()).getAll(STORE_NAME)).map(read);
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
  const db = await open();
  const item = withDetails(background);

  try {
    return await db.add(STORE_NAME, item);
  } catch (error) {
    if (!holdsFiles(item)) {
      throw error;
    }

    return db.add(STORE_NAME, await asBytes(item));
  }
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
  const found = await change(id, (item) => ({ ...item, ...metadata, updatedAt: Date.now() }));

  if (!found) {
    throw new Error('Background not found');
  }
}

export async function getBackground(id: number) {
  try {
    const background = await (await open()).get(STORE_NAME, id);

    return background && asFile(read(background));
  } catch (error) {
    console.error('Error getting a background from IndexedDB:', error);
    return undefined;
  }
}

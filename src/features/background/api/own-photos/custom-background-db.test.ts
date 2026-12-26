import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addBackground,
  addNewBackgrounds,
  backgroundsMoved,
  clearAllBackgrounds,
  deleteBackgrounds,
  getAllBackgrounds,
  getBackground,
  getBackgroundCount,
  updateBackgroundMetadata,
} from '@/features/background/api/own-photos/custom-background-db';

const dataUrl = (text: string) => `data:image/png;base64,${btoa(text)}`;
const names = async () => (await getAllBackgrounds()).map(({ name }) => name);

beforeEach(() => clearAllBackgrounds());

describe('custom background database', () => {
  it('adds, updates and deletes backgrounds', async () => {
    const id = await addBackground({ url: dataUrl('a'), name: 'A' });

    await addBackground({ url: 'https://a.test/b.png', name: 'B' });
    const last = await addBackground({ url: 'https://a.test/c.png', name: 'C' });

    await updateBackgroundMetadata(id, { folder: 'trees' });
    expect(await names()).toEqual(['A', 'B', 'C']);
    expect((await getAllBackgrounds())[0]).toMatchObject({ id, folder: 'trees' });

    await deleteBackgrounds([id, last]);
    expect(await names()).toEqual(['B']);
    expect(await getBackgroundCount()).toBe(1);
  });

  it('rejects metadata for a missing background', async () => {
    await expect(updateBackgroundMetadata(-1, {})).rejects.toThrow('Background not found');
  });

  it('only adds what is not there yet', async () => {
    await addBackground({ url: dataUrl('one'), name: 'Mine' });
    await addBackground({ url: 'https://a.test/b.png' });

    const { added } = await addNewBackgrounds([
      { url: dataUrl('one'), name: 'Copy' },
      dataUrl('two'),
      dataUrl('two'),
      'https://a.test/b.png',
      'https://a.test/c.png',
    ]);

    expect(added).toHaveLength(2);
    expect(await getBackgroundCount()).toBe(4);
  });
});

describe('photos stored as text by earlier versions', () => {
  const store = async (items: object[]) => {
    const db = await openDB('MueCustomBackgrounds', 1);

    await Promise.all(items.map((item) => db.add('backgrounds', item)));
    db.close();
  };

  it('become files and keep everything else', async () => {
    await store([
      { url: dataUrl('hello'), name: 'Sea', folder: 'Trips', blurHash: 'x', uploadDate: 5 },
      { url: dataUrl('hi') },
      { url: 'https://a.test/b.png', name: 'Linked' },
    ]);

    expect(await getAllBackgrounds()).toHaveLength(3);
    await backgroundsMoved();

    const [sea, plain, linked] = await getAllBackgrounds();

    expect(sea).toMatchObject({ name: 'Sea', folder: 'Trips', blurHash: 'x', uploadDate: 5 });
    expect(sea).not.toHaveProperty('url');
    expect(sea!.fileSize).toBe(5);
    expect(sea!.file!.type).toBe('image/png');
    expect(await sea!.file!.text()).toBe('hello');
    expect(await plain!.file!.text()).toBe('hi');
    expect(linked).toMatchObject({ url: 'https://a.test/b.png', name: 'Linked' });
  });

  it('can be shown before they are files, and stay when they cannot become one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await store([{ url: dataUrl('hello') }, { url: 'data:image/png;base64,%%%' }]);

    const [good, bad] = await getAllBackgrounds();

    expect(await (await getBackground(good!.id!))!.file!.text()).toBe('hello');
    await backgroundsMoved();
    expect(await getBackground(bad!.id!)).toMatchObject({ url: 'data:image/png;base64,%%%' });
  });
});

describe('a browser that refuses to store files', () => {
  const refuse = (method: 'add' | 'put') => {
    const original = IDBObjectStore.prototype[method];

    vi.spyOn(IDBObjectStore.prototype, method).mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      const [{ file, thumbnail }] = args;

      if (file instanceof Blob || thumbnail instanceof Blob) {
        throw new DOMException('Error preparing Blob/File data', 'UnknownError');
      }

      return original.apply(this, args);
    });
  };

  beforeEach(() => {
    refuse('add');
    refuse('put');
  });

  afterEach(() => vi.restoreAllMocks());

  it('keeps photos and their thumbnails anyway', async () => {
    const id = await addBackground({ url: dataUrl('hello'), name: 'Sea' });
    const thumbnail = new Blob(['small'], { type: 'image/webp' });

    await updateBackgroundMetadata(id, { thumbnail, folder: 'Trips' });

    const [sea] = await getAllBackgrounds();

    expect(sea).toMatchObject({ name: 'Sea', folder: 'Trips' });
    expect(sea!.file!.type).toBe('image/png');
    expect(await sea!.file!.text()).toBe('hello');
    expect(await (sea!.thumbnail as Blob).text()).toBe('small');
    expect(await (await getBackground(id))!.file!.text()).toBe('hello');
  });
});

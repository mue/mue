import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  addBackground,
  clearAllBackgrounds,
  deleteBackgrounds,
  getAllBackgroundsWithMetadata,
  getBackgroundCount,
  updateBackground,
  updateBackgroundMetadata,
} from '@/features/background/api/custom-background-db';

const urls = async () => (await getAllBackgroundsWithMetadata()).map(({ url }) => url);

beforeEach(() => clearAllBackgrounds());

describe('custom background database', () => {
  it('adds, updates and deletes backgrounds', async () => {
    const id = await addBackground('a');

    await addBackground({ url: 'b', name: 'B' });
    const last = await addBackground('c');

    await updateBackground(1, 'b2');
    await updateBackgroundMetadata(id, { folder: 'trees' });
    expect(await urls()).toEqual(['a', 'b2', 'c']);
    expect((await getAllBackgroundsWithMetadata())[0]).toMatchObject({ id, folder: 'trees' });

    await deleteBackgrounds([id, last]);
    expect(await urls()).toEqual(['b2']);
    expect(await getBackgroundCount()).toBe(1);
  });

  it('rejects metadata for a missing background', async () => {
    await expect(updateBackgroundMetadata(-1, {})).rejects.toThrow('Background not found');
  });
});

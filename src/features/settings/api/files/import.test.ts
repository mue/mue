import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAppState } from '@/lib/app-state';
import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { toast } from '@/lib/toast';

import {
  addBackground,
  clearAllBackgrounds,
  getAllBackgrounds,
  getBackgroundCount,
} from '@/features/background/api/own-photos/custom-background-db';
import { backgroundState } from '@/features/background/state';
import { getLibrary } from '@/features/marketplace/library';
import { quoteState } from '@/features/quote/state';
import { createBackup, uploadedImages } from '@/features/settings/api/files/export';
import { importSettings } from '@/features/settings/api/files/import';

vi.mock('@/lib/toast', () => ({ toast: vi.fn() }));

vi.mock('@/features/marketplace/api/item', () => ({
  fetchMarketplaceItem: async (id: string) => ({
    id,
    name: id,
    type: id === '0c8a5bdebd13' ? 'quotes' : 'photos',
  }),
}));

beforeEach(async () => {
  vi.stubGlobal('fetch', async () => new Response('{}'));
  resetStorage();
  await clearAllBackgrounds();
});

it('brings uploaded photos, favourites and packs from a 7.x file', async () => {
  importSettings(
    JSON.stringify({
      greetingName: 'Ada',
      backgroundType: 'custom',
      quoteType: 'custom',
      customQuote: '[{"quote":"Be kind","author":"Ada"}]',
      customBackground: '["data:image/png;base64,AAAA"]',
      favourite: '{"type":"custom","url":"data:image/png;base64,AAAA"}',
      favouriteQuote: '"Be kind" - Ada',
    }),
  );

  await vi.waitFor(() => expect(getAppState().defaultPacksPending).toBe(false));
  await vi.waitFor(() => expect(getLibrary().installed).toHaveLength(3));

  expect(await getBackgroundCount()).toBe(1);
  expect(backgroundState.getState().favourite?.url).toBe('data:image/png;base64,AAAA');
  expect(quoteState.getState().favourite).toMatchObject({ quote: '"Be kind"', author: 'Ada' });
  expect(getSetting('greeting.name')).toBe('Ada');
  expect(getSetting('background.type')).toBe('custom');
  expect(getSetting('quote.type')).toBe('custom');
});

it.each([
  'hello',
  'null',
  '[]',
  '{"a":1}',
  '{"name":"Forest","type":"settings","version":"1.0","settings":{"theme":"dark"}}',
  '{"name":"Hello","type":"quotes","message":"true"}',
])('changes nothing for a file that is not a backup: %s', (json) => {
  setSetting('greeting.name', 'Ada');
  const before = settingsStore.getState();

  expect(importSettings(json)).toBe(false);
  expect(settingsStore.getState()).toBe(before);
  expect(toast).toHaveBeenLastCalledWith(expect.stringContaining("can't read this file"));
});

it('brings back a theme from an 8.0 file, and undoes the whole import', () => {
  setSetting('greeting.name', 'Ada');
  setSetting('app.accent', '#112233');

  const palette = { background: '#101820', text: '#ffffff', accent: '#88ccff' };
  const { app, ...sections } = settingsStore.getState();
  const file = { ...sections, app: { ...app, theme: 'custom', palette, accent: '' } };

  const imported = importSettings(
    JSON.stringify({
      version: 8,
      settings: { ...file, greeting: { ...file.greeting, name: 'Bo' } },
      library: { installed: [{ id: 'q', name: 'Q', type: 'quotes' }] },
    }),
  );

  expect(imported).toBe(true);
  expect(getSetting('app.theme')).toBe('custom');
  expect(getSetting('app.palette')).toEqual(palette);
  expect(getSetting('greeting.name')).toBe('Bo');
  expect(getLibrary().installed).toHaveLength(1);

  const [, options] = vi.mocked(toast).mock.lastCall!;

  (options as unknown as { action: { onClick: () => void } }).action.onClick();

  expect(getSetting('app.theme')).toBe('auto');
  expect(getSetting('app.accent')).toBe('#112233');
  expect(getSetting('greeting.name')).toBe('Ada');
  expect(getLibrary().installed).toHaveLength(0);
});

it('starts with the standard colours when a file has none', () => {
  importSettings(JSON.stringify({ version: 8, settings: { app: { theme: 'dark' } } }));

  expect(getSetting('app.theme')).toBe('dark');
  expect(getSetting('app.accent')).toBe('');
  expect(Object.keys(getSetting('app.palette'))).toEqual(['background', 'text', 'accent']);
});

describe('uploaded images', () => {
  const file = (text: string) => new Blob([text], { type: 'image/png' });

  const undo = () => {
    const [, options] = vi.mocked(toast).mock.lastCall!;

    (options as unknown as { action: { onClick: () => void } }).action.onClick();
  };

  const names = async () => (await getAllBackgrounds()).map(({ name }) => name).toSorted();

  beforeEach(async () => {
    await addBackground({ file: file('sea'), name: 'Sea', folder: 'Trips', uploadDate: 7 });
    await addBackground({ file: file('sky'), name: 'Sky' });
    await addBackground({ url: 'https://a.test/b.png', name: 'Linked' });
  });

  it('are counted, and left out unless asked for', async () => {
    expect(await uploadedImages()).toEqual({ count: 2, size: 6, tooBig: false });

    const { backgrounds, version } = JSON.parse(await (await createBackup(false)).text());

    expect(version).toBe(8);
    expect(backgrounds).toMatchObject([{ url: 'https://a.test/b.png', name: 'Linked' }]);
  });

  it('come back with their details, without doubling the ones still there', async () => {
    const backup = await (await createBackup(true)).text();
    const [sea] = await getAllBackgrounds();

    await clearAllBackgrounds();
    await addBackground({ file: file('sky'), name: 'Renamed' });
    importSettings(backup);
    await vi.waitFor(async () => expect(await names()).toEqual(['Linked', 'Renamed', 'Sea']));

    const restored = (await getAllBackgrounds()).find(({ name }) => name === 'Sea')!;

    expect(restored).toMatchObject({ folder: 'Trips', uploadDate: 7, fileSize: 3 });
    expect(await restored.file!.text()).toBe(await sea!.file!.text());

    undo();
    await vi.waitFor(async () => expect(await names()).toEqual(['Renamed']));
  });

  it('are only taken from a file when they are images or videos', async () => {
    await clearAllBackgrounds();

    importSettings(
      JSON.stringify({
        version: 8,
        settings: {},
        backgrounds: [
          null,
          { url: 'data:text/html;base64,AAAA' },
          { url: 'javascript:alert(1)' },
          { url: 'data:image/png;base64,AAAA', name: 5, dimensions: 'big' },
        ],
      }),
    );

    await vi.waitFor(async () => expect(await getBackgroundCount()).toBe(1));
    expect((await getAllBackgrounds())[0]).toMatchObject({ folder: '', dimensions: null });
  });
});

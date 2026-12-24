import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';

import { getAppState } from '@/lib/app-state';
import { getSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  clearAllBackgrounds,
  getBackgroundCount,
} from '@/features/background/api/custom-background-db';
import { backgroundState } from '@/features/background/state';
import { getLibrary } from '@/features/marketplace/library';
import { quoteState } from '@/features/quote/state';
import { importSettings } from '@/features/settings/api/import';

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

import { afterEach, expect, it, vi } from 'vitest';

import { askPack } from '@/features/background/api/packs/ask-pack';
import type { MarketplaceItem } from '@/features/marketplace/types';

const pack = { id: 'mue', name: 'Mue', type: 'photos', api_endpoint: 'https://api.test/random' };

afterEach(() => {
  vi.unstubAllGlobals();
});

it('tells the photo service it can take AVIF', async () => {
  const fetch = vi.fn(async () => Response.json([{ file: 'https://img.test/a.avif' }]));

  vi.stubGlobal('fetch', fetch);

  await askPack(pack as MarketplaceItem, {});

  expect(fetch).toHaveBeenCalledWith(expect.any(String), {
    headers: { accept: 'application/json, image/avif' },
  });
});

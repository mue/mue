import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { getAppState, setAppState } from '@/lib/app-state';
import { queryClient } from '@/lib/query';
import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { updateDaily, updatePacks } from '@/features/marketplace/api/updates/update-packs';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const OLD = '2026-12-01T00:00:00.000Z';
const NEW = '2026-12-20T00:00:00.000Z';

const pack = (id: string, changes: Partial<MarketplaceItem> = {}): MarketplaceItem => ({
  id,
  name: id,
  type: 'quotes',
  updated_at: OLD,
  quotes: [{ quote: 'old' }],
  ...changes,
});

const widget = (updated_at: string, site: string) => {
  return pack('widget', {
    type: 'widget',
    quotes: undefined,
    updated_at,
    recipe: {
      v: 1,
      data: { answer: { url: `https://${site}/one` } },
      view: [{ text: '{data.answer.text}' }],
    },
  });
};

function serve(latest: MarketplaceItem[]) {
  const fetching = vi.fn((input: string) => {
    const url = String(input);
    const found = latest.find(({ id }) => url.endsWith(`/item/${id}`));

    return Promise.resolve(
      Response.json(
        found
          ? { data: found }
          : Object.fromEntries(latest.map(({ id, updated_at }) => [id, updated_at])),
      ),
    );
  });

  vi.stubGlobal('fetch', fetching);
  return fetching;
}

const install = (...installed: MarketplaceItem[]) => updateLibrary({ installed });
const installedPack = (id: string) => getLibrary().installed.find((item) => item.id === id);

beforeEach(() => {
  resetStorage();
  queryClient.clear();
});

afterEach(() => vi.unstubAllGlobals());

it('only fetches what changed, and leaves setups and files alone', async () => {
  install(
    pack('changed'),
    pack('same'),
    pack('setup', { type: 'settings' }),
    pack('own', { sideload: true }),
  );

  updateLibrary({ enabled: { changed: false } });

  const fetching = serve([
    pack('changed', { updated_at: NEW, quotes: [{ quote: 'new' }] }),
    pack('same'),
    pack('setup', { type: 'settings', updated_at: NEW }),
    pack('own', { updated_at: NEW }),
  ]);

  expect(await updatePacks({ quiet: true })).toEqual({ updated: 1, waiting: 0, failed: 0 });
  expect(fetching).toHaveBeenCalledTimes(2);
  expect(installedPack('changed')?.quotes).toEqual([{ quote: 'new' }]);
  expect(getLibrary().enabled).toEqual({ changed: false });
});

it('keeps a widget as it is until someone agrees to its new site', async () => {
  install(widget(OLD, 'one.example.com'));
  serve([widget(NEW, 'two.example.com')]);

  expect(await updatePacks({ quiet: true })).toEqual({ updated: 0, waiting: 1, failed: 0 });
  expect(installedPack('widget')?.updated_at).toBe(OLD);
  expect(getAppState().updatesWaiting).toEqual({ widget: NEW });
});

it('checks once a day, and never offline', async () => {
  install(pack('changed'));
  const fetching = serve([pack('changed', { updated_at: NEW })]);

  setSetting('app.offlineMode', true);
  await updateDaily();
  expect(fetching).not.toHaveBeenCalled();

  setSetting('app.offlineMode', false);
  await updateDaily();
  await updateDaily();
  expect(fetching).toHaveBeenCalledTimes(2);

  setAppState({ updatesCheckedAt: Date.now() - 25 * 60 * 60 * 1000 });
  await updateDaily();
  expect(fetching).toHaveBeenCalledTimes(3);
});

it('tries again next time when the check fails', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
  await updateDaily();
  expect(getAppState().updatesCheckedAt).toBe(0);
});

it('keeps a widget that works when the new version is for a newer Mue', async () => {
  const before = widget(OLD, 'one.example.com');

  install(before);
  serve([{ ...widget(NEW, 'one.example.com'), recipe: { v: 99, view: [] } }]);

  expect(await updatePacks({ quiet: true })).toEqual({ updated: 0, waiting: 0, failed: 0 });
  expect(installedPack('widget')).toEqual(before);
});

it('asks before photos come from another site, and leaves packs that are off alone', async () => {
  const live = (changes: Partial<MarketplaceItem>) => {
    return pack('live', { type: 'photos', api_enabled: true, ...changes });
  };

  install(live({ api_endpoint: 'https://one.example.com/a' }));
  updateLibrary({ enabled: { live: false } });
  serve([live({ api_endpoint: 'https://two.example.com/a', updated_at: NEW })]);

  expect((await updatePacks({ quiet: true })).waiting).toBe(1);

  const fetching = serve([live({ api_endpoint: 'https://one.example.com/b', updated_at: NEW })]);

  expect((await updatePacks({ quiet: true })).updated).toBe(1);
  expect(fetching).toHaveBeenCalledTimes(2);
});

it('says when it failed, tries again and forgets nothing that waits', async () => {
  install(widget(OLD, 'one.example.com'));
  setAppState({ updatesWaiting: { widget: NEW } });

  vi.stubGlobal('fetch', (input: string) => {
    return Promise.resolve(
      String(input).endsWith('versions.json')
        ? Response.json({ widget: NEW })
        : new Response('', { status: 500 }),
    );
  });

  expect(await updatePacks({ quiet: true })).toEqual({ updated: 0, waiting: 0, failed: 1 });
  expect(getAppState()).toMatchObject({ updatesCheckedAt: 0, updatesWaiting: { widget: NEW } });
});

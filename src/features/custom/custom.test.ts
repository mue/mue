import 'fake-indexeddb/auto';
import crypto from '@mue/widget-kit/examples/custom/crypto-price.json';
import dog from '@mue/widget-kit/examples/custom/dog-photo.json';
import sun from '@mue/widget-kit/examples/custom/sunrise-and-sunset.json';
import { encodeSetup, readShare } from '@mue/widget-kit/link';
import { createSetup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { uiStore } from '@/lib/ui';

import { forgetAnswers, readAnswer } from '@/features/custom/api/answers';
import { loadAnswer } from '@/features/custom/api/load-answer';
import { addRecipe, countUses } from '@/features/custom/api/packs';
import { receiveWidget } from '@/features/custom/api/receive';
import { removePacks } from '@/features/marketplace/api/uninstall';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { startSetup } from '@/features/setups/api/start-setup';
import { setupState } from '@/features/setups/api/state';

const pack = (item: object, id: string) => ({ ...item, id }) as MarketplaceItem;
const customs = () => getSetting('widgets.items').filter(({ type }) => type === 'custom');
const dialog = () => uiStore.getState().setupDialog;

const URL = 'https://api.example.com/data';
const MINUTE = 60_000;

let answer: () => Promise<Response>;
const request = vi.fn((..._: unknown[]) => answer());

beforeEach(async () => {
  resetStorage();
  uiStore.setState({ setupDialog: null });
  await forgetAnswers();

  answer = () => Promise.resolve(new Response('{"n":1}'));
  request.mockClear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T12:00:00Z') });
  vi.stubGlobal('fetch', request);
});

describe('loading data', () => {
  const source = { url: URL, every: 60 * MINUTE };

  it('asks once, keeps the answer and asks again only when it is due', async () => {
    expect(await loadAnswer(source)).toMatchObject({ value: { n: 1 } });
    await loadAnswer(source);
    vi.advanceTimersByTime(59 * MINUTE);
    await loadAnswer(source);
    expect(request).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2 * MINUTE);
    await loadAnswer(source);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('sends no cookies or referrer', async () => {
    await loadAnswer(source);

    expect(request.mock.calls[0]).toMatchObject([
      URL,
      { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer' },
    ]);
  });

  it('keeps the last values when a site fails, and leaves it alone for a while', async () => {
    await loadAnswer(source);
    vi.setSystemTime(Date.now() + 61 * MINUTE);
    answer = () => Promise.resolve(new Response('', { status: 500 }));

    const onKept = vi.fn();

    expect(await loadAnswer(source, { onKept })).toMatchObject({
      value: { n: 1 },
      error: 'refused',
    });

    expect(onKept).toHaveBeenCalledWith(expect.objectContaining({ value: { n: 1 } }));
    await loadAnswer(source);
    expect(request).toHaveBeenCalledTimes(2);

    vi.setSystemTime(Date.now() + 6 * MINUTE);
    answer = () => Promise.resolve(new Response('{"n":2}'));
    expect(await loadAnswer(source)).toMatchObject({ value: { n: 2 } });
    expect((await readAnswer(URL))?.error).toBeUndefined();
  });

  it('asks for nothing in offline mode', async () => {
    expect(await loadAnswer(source, { offline: true })).toBeNull();
    await loadAnswer(source);
    vi.setSystemTime(Date.now() + 600 * MINUTE);
    expect(await loadAnswer(source, { offline: true })).toMatchObject({ value: { n: 1 } });
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('packs', () => {
  it('removes the widgets that use a pack with it, and puts them back', () => {
    updateLibrary({ installed: [pack(crypto, 'crypto'), pack(dog, 'dog')] });
    addRecipe('crypto', { coin: 'bitcoin' });
    addRecipe('dog');
    addRecipe('crypto', { coin: 'ethereum' });

    const before = getSetting('widgets.items');

    expect(countUses(getLibrary().installed.slice(0, 1))).toBe(2);
    const undo = removePacks(getLibrary().installed.slice(0, 1));

    expect(customs()).toHaveLength(1);
    undo();
    expect(getSetting('widgets.items')).toEqual(before);
  });

  it('asks before adding a file, and says what is wrong with a broken one', () => {
    expect(receiveWidget(crypto as MarketplaceItem, true)).toBe('asking');
    expect(dialog()).toMatchObject({ kind: 'widget', pack: { sideload: true } });
    expect(getLibrary().installed).toEqual([]);

    const broken = { ...crypto, recipe: { v: 1 } };

    expect(receiveWidget(broken as MarketplaceItem, true)).toBe('refused');
    expect(dialog()).toMatchObject({ kind: 'problems', name: 'Crypto price' });
  });

  it('refuses hostile recipes', () => {
    for (const url of ['http://a.com/x', 'https://192.168.0.1/x', 'https://{options.coin}/x']) {
      const recipe = { ...crypto.recipe, data: { coin: { url } } };

      expect(receiveWidget({ ...crypto, recipe } as MarketplaceItem)).toBe('refused');
    }
  });

  it('updates quietly, and asks again when there is a new site', () => {
    const old = { ...crypto, sideload: true } as MarketplaceItem;

    updateLibrary({ installed: [old] });
    const view = [{ text: 'New' }, ...crypto.recipe.view];

    receiveWidget({ ...crypto, recipe: { ...crypto.recipe, view } } as MarketplaceItem, true);
    expect(getLibrary().installed[0]!.recipe).toMatchObject({ view });
    expect(dialog()).toBeNull();

    const current = getLibrary().installed;
    const images = ['new.example.com'];

    receiveWidget({ ...crypto, recipe: { ...crypto.recipe, images } } as MarketplaceItem, true);
    expect(dialog()).toMatchObject({ kind: 'widget', before: { name: 'Crypto price' } });
    expect(getLibrary().installed).toBe(current);
  });
});

describe('sharing', () => {
  const share = () => createSetup(setupState(settingsStore.getState()), setupDefinitions);

  it('names the widget and its choices, and never the recipe or a place', () => {
    updateLibrary({ installed: [pack(crypto, 'crypto'), pack(sun, 'sun')] });
    addRecipe('crypto', { coin: 'ethereum' });
    addRecipe('sun', { place: { name: 'Secretville', lat: 1, lon: 2 } });

    const { setup } = readShare(encodeSetup(share()), setupDefinitions);
    const shared = setup.widgets!.filter(({ type }) => type === 'custom');

    expect(shared.map(({ settings }) => settings)).toEqual([
      { recipe: 'crypto', options: { coin: 'ethereum' } },
      { recipe: 'sun' },
    ]);

    expect(JSON.stringify(setup)).not.toMatch(/Secretville|coingecko/);
  });

  it('never turns one custom widget into another', () => {
    updateLibrary({ installed: [pack(crypto, 'crypto'), pack(dog, 'dog')] });
    const mine = addRecipe('crypto', { coin: 'cardano' });

    const setup = {
      v: 1,
      widgets: [{ type: 'custom', place: 'center' as const, settings: { recipe: 'dog' } }],
    };

    startSetup({ name: 'Dogs', type: 'settings', setup }, setup, []);

    expect(customs().find(({ id }) => id === mine)).toMatchObject({
      hidden: true,
      settings: { recipe: 'crypto', options: { coin: 'cardano' } },
    });

    expect(customs().filter(({ hidden }) => !hidden)).toMatchObject([
      { settings: { recipe: 'dog' } },
    ]);
  });
});

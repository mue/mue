import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { uiStore } from '@/lib/ui';

import { loadBackground, shouldReplaceOnOpen } from '@/features/background/api/background-loader';
import { backgroundState } from '@/features/background/state';
import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { updateLibrary } from '@/features/marketplace/library';
import { loadQuote, shouldReplaceQuoteOnOpen } from '@/features/quote/api/quote-loader';

const photos = (id: string, extra = {}) => ({
  id,
  name: id,
  type: 'photos',
  photos: [{ photographer: 'P', location: 'L', url: { default: `https://img/${id}.jpg` } }],
  ...extra,
});

const quotes = (id: string) => ({
  id,
  name: id,
  type: 'quotes',
  quotes: [{ quote: `From ${id}`, author: 'A' }],
});

const requests = () => {
  const { backgroundRequest, quoteRequest } = uiStore.getState();

  return { backgroundRequest, quoteRequest };
};

const shown = async () => (await loadBackground())?.photoInfo?.pack_id;

beforeEach(async () => {
  resetStorage();
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}')));
  setSetting('background.frequency', 'day');
  setSetting('quote.frequency', 'day');
  install('photos', photos('old'));
  install('quotes', quotes('old-quotes'));
  await loadBackground();
  loadQuote();
});

describe('installing a photo pack', () => {
  it('leaves the page alone, then shows the new pack once, however often photos change', async () => {
    const before = requests();
    const show = install('photos', photos('new'));

    expect(requests()).toEqual(before);
    expect(show).toBeTypeOf('function');
    expect(shouldReplaceOnOpen()).toBe(true);
    expect(await shown()).toBe('new');
    expect(shouldReplaceOnOpen()).toBe(false);
  });

  it('asks for a new background when told to show it now', () => {
    const before = requests().backgroundRequest;

    install('photos', photos('new'))?.();
    expect(requests().backgroundRequest).not.toBe(before);
  });

  it('puts the source back if the pack is removed before it was shown', async () => {
    setSetting('background.type', 'custom');
    install('photos', photos('new'));
    install('photos', photos('newer'));
    expect(getSetting('background.type')).toBe('photo_pack');
    uninstall('photos', 'newer');
    expect(getSetting('background.type')).toBe('custom');
  });

  it('keeps your source when the pack cannot work without a key', () => {
    setSetting('background.type', 'custom');
    expect(install('photos', photos('keyed', { requires_api_key: true }))).toBeUndefined();
    expect(getSetting('background.type')).toBe('custom');
    expect(backgroundState.getState().waitingPack).toBeNull();
  });

  it('promises nothing while a favourite is pinned', () => {
    backgroundState.setState({ favourite: { type: 'photo_pack', url: 'https://img/fav.jpg' } });
    expect(install('photos', photos('new'))).toBeUndefined();
  });
});

describe('removing or switching off a photo pack', () => {
  it('leaves the page alone and replaces its photo on the next tab', () => {
    const before = requests();

    uninstall('photos', 'old');
    expect(requests()).toEqual(before);
    expect(shouldReplaceOnOpen()).toBe(true);
  });

  it('replaces the photo of a pack that was switched off', () => {
    expect(shouldReplaceOnOpen()).toBe(false);
    updateLibrary({ enabled: { old: false } });
    expect(shouldReplaceOnOpen()).toBe(true);
  });
});

describe('quote packs', () => {
  it('waits for the next tab, then shows the new pack once', () => {
    const before = requests();

    install('quotes', quotes('new-quotes'));
    expect(requests()).toEqual(before);
    expect(shouldReplaceQuoteOnOpen()).toBe(true);
    expect(loadQuote().packId).toBe('new-quotes');
    expect(shouldReplaceQuoteOnOpen()).toBe(false);
  });

  it('replaces the quote of a removed pack on the next tab', () => {
    uninstall('quotes', 'old-quotes');
    expect(shouldReplaceQuoteOnOpen()).toBe(true);
  });
});

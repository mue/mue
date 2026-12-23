import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const wikidata = vi.hoisted(() => ({ fetchAuthorFromWikidata: vi.fn() }));
vi.mock('@/features/quote/api/wikidata-author-fetcher', () => wikidata);

const native = {
  setItem: Storage.prototype.setItem,
  removeItem: Storage.prototype.removeItem,
  clear: Storage.prototype.clear,
};

async function load(values: Record<string, string> = {}) {
  vi.resetModules();
  fakeBrowser.reset();
  native.clear.call(localStorage);
  for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  const settings = await import('@/lib/settings');
  await settings.initSettings();
  return import('@/features/quote/api/quote-loader');
}

const pack = (quotes: object[], extra: object = {}) =>
  JSON.stringify([
    {
      type: 'quotes',
      id: 'pack',
      name: 'pack',
      display_name: 'Pack',
      icon_url: 'icon.png',
      quotes,
      ...extra,
    },
  ]);

afterEach(() => {
  Object.assign(Storage.prototype, native);
  wikidata.fetchAuthorFromWikidata.mockReset();
});

describe('selectQuote', () => {
  it('picks a valid custom quote and reports none when empty', async () => {
    const { selectQuote } = await load({
      quoteType: 'custom',
      customQuote: '[{"quote":"  "},{"quote":"Be kind"}]',
    });
    expect(selectQuote()).toMatchObject({
      quote: '"Be kind"',
      author: 'Unknown',
      needsAuthorData: true,
    });

    localStorage.setItem('customQuote', '[]');
    expect(selectQuote()).toEqual({ noQuote: true });
  });

  it('reads a 7.x plain text custom quote', async () => {
    const { selectQuote } = await load({
      quoteType: 'custom',
      customQuote: 'Plain',
      customQuoteAuthor: 'Me',
    });
    expect(selectQuote()).toMatchObject({ quote: '"Plain"', author: 'Me' });
  });

  it('uses enabled quote packs and falls back to offline quotes', async () => {
    const { selectQuote } = await load({ installed: pack([{ quote: 'Packed', author: 'Ada' }]) });
    expect(selectQuote()).toMatchObject({
      quote: '"Packed"',
      author: 'Ada',
      realAuthor: 'Ada',
      packName: 'Pack',
      fallbackauthorimg: 'icon.png',
      needsAuthorData: true,
    });

    localStorage.setItem('enabledPacks', '{"pack":false}');
    expect(selectQuote()).toMatchObject({ needsAuthorData: false, packName: null });
  });

  it('shows the pack name when a quote has no author', async () => {
    const { selectQuote } = await load({ installed: pack([{ quote: 'Anon' }]) });
    expect(selectQuote()).toMatchObject({
      author: 'Pack',
      realAuthor: null,
      needsAuthorData: false,
    });
  });

  it('migrates the old api quote type', async () => {
    const { selectQuote } = await load({ quoteType: 'api', offlineMode: 'true' });
    selectQuote();
    expect(localStorage.getItem('quoteType')).toBe('quote_pack');
  });
});

describe('withAuthor', () => {
  it('adds Wikidata details', async () => {
    wikidata.fetchAuthorFromWikidata.mockResolvedValue({
      imageUrl: 'ada.jpg',
      imageLicense: 'CC BY',
      occupation: 'mathematician',
      wikipediaLink: 'https://wiki/Ada',
    });
    const { withAuthor } = await load();
    expect(await withAuthor({ quote: '"q"', author: 'Ada', needsAuthorData: true })).toMatchObject({
      authorimg: 'ada.jpg',
      authorimglicense: 'CC BY',
      authorOccupation: 'mathematician',
      authorlink: 'https://wiki/Ada',
    });
  });

  it('falls back to the pack icon without an author photo', async () => {
    wikidata.fetchAuthorFromWikidata.mockResolvedValue({ occupation: 'poet' });
    const { withAuthor } = await load();
    expect(
      await withAuthor({ author: 'Ada', needsAuthorData: true, fallbackauthorimg: 'icon.png' }),
    ).toMatchObject({ authorimg: 'icon.png', authorimglicense: null, authorOccupation: 'poet' });
  });

  it('skips lookups when author images are off', async () => {
    const { withAuthor } = await load({ authorImg: 'false' });
    expect(await withAuthor({ author: 'Ada', needsAuthorData: true })).toMatchObject({
      authorimg: null,
    });
    expect(wikidata.fetchAuthorFromWikidata).not.toHaveBeenCalled();
  });
});

describe('loadQuote', () => {
  it('shows the favourite quote first', async () => {
    wikidata.fetchAuthorFromWikidata.mockResolvedValue(null);
    const { loadQuote } = await load({ favouriteQuote: '"Stay" - Ada' });
    const show = vi.fn();
    await loadQuote(show);
    expect(show).toHaveBeenLastCalledWith(
      expect.objectContaining({ quote: '"Stay"', author: 'Ada' }),
    );
  });

  it('saves the shown quote as current', async () => {
    const { loadQuote } = await load({ offlineMode: 'true' });
    const show = vi.fn();
    await loadQuote(show);
    expect(JSON.parse(localStorage.getItem('currentQuote')!)).toEqual(show.mock.calls[0]![0]);
  });
});

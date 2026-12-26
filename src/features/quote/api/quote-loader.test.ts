import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { updateLibrary } from '@/features/marketplace/library';
import {
  editShownQuote,
  getAuthorData,
  loadQuote,
  prepareQuote,
  selectQuote,
  withAuthor,
} from '@/features/quote/api/quote-loader';
import { quoteSlot, quoteState } from '@/features/quote/state';
import { addWidget } from '@/features/widgets/api/items/add';

const wikidata = vi.hoisted(() => ({ fetchAuthorFromWikidata: vi.fn() }));

vi.mock('@/features/quote/api/wikidata-author-fetcher', () => wikidata);

const pack = (quotes: { quote: string; author?: string }[]) => {
  return updateLibrary({
    installed: [
      {
        type: 'quotes',
        id: 'pack',
        name: 'pack',
        display_name: 'Pack',
        icon_url: 'icon.png',
        quotes,
      },
    ],
  });
};

beforeEach(() => resetStorage());

afterEach(() => {
  wikidata.fetchAuthorFromWikidata.mockReset();
});

describe('selectQuote', () => {
  it('picks a valid custom quote and reports none when empty', () => {
    setSetting('quote.type', 'custom');

    setSetting('quote.custom', [
      { quote: '  ', author: '' },
      { quote: 'Be kind', author: '' },
    ]);

    expect(selectQuote()).toMatchObject({
      quote: '"Be kind"',
      author: 'Unknown',
      needsAuthorData: true,
    });

    setSetting('quote.custom', []);
    expect(selectQuote()).toEqual({ noQuote: true });
  });

  it('uses enabled quote packs and falls back to offline quotes', () => {
    pack([{ quote: 'Packed', author: 'Ada' }]);

    expect(selectQuote()).toMatchObject({
      quote: '"Packed"',
      author: 'Ada',
      realAuthor: 'Ada',
      packName: 'Pack',
      fallbackauthorimg: 'icon.png',
      needsAuthorData: true,
    });

    updateLibrary({ enabled: { pack: false } });
    expect(selectQuote()).toMatchObject({ needsAuthorData: false });
    expect(selectQuote().packName).toBeUndefined();
  });

  it('shows the pack name when a quote has no author', () => {
    pack([{ quote: 'Anon' }]);

    expect(selectQuote()).toMatchObject({
      author: 'Pack',
      realAuthor: null,
      needsAuthorData: false,
    });
  });

  it('avoids quotes it showed recently', () => {
    pack([{ quote: 'One' }, { quote: 'Two' }]);
    const first = selectQuote().quote;

    expect(selectQuote().quote).not.toBe(first);
  });
});

describe('author details', () => {
  it('adds Wikidata details', async () => {
    wikidata.fetchAuthorFromWikidata.mockResolvedValue({
      imageUrl: 'ada.jpg',
      imageLicense: 'CC BY',
      occupation: 'mathematician',
      wikipediaLink: 'https://wiki/Ada',
    });

    const author = await getAuthorData('Ada');

    expect(withAuthor({ quote: '"q"', author: 'Ada' }, author)).toMatchObject({
      authorimg: 'ada.jpg',
      authorimglicense: 'CC BY',
      authorOccupation: 'mathematician',
      authorlink: 'https://wiki/Ada',
    });
  });

  it('falls back to the pack icon without an author photo', async () => {
    wikidata.fetchAuthorFromWikidata.mockResolvedValue({ occupation: 'poet' });
    const author = await getAuthorData('Ada');

    expect(withAuthor({ author: 'Ada', fallbackauthorimg: 'icon.png' }, author)).toMatchObject({
      authorimg: 'icon.png',
      authorimglicense: null,
      authorOccupation: 'poet',
    });
  });

  it('skips unknown authors', async () => {
    expect((await getAuthorData('Unknown')).authorimg).toBeNull();
    expect(wikidata.fetchAuthorFromWikidata).not.toHaveBeenCalled();
  });
});

describe('copies of the quote widget', () => {
  it('load their own quote from their own settings', () => {
    const copy = addWidget('quote');

    setSetting('quote.type', 'custom', copy);
    setSetting('quote.custom', [{ quote: 'Copy', author: 'Ada' }], copy);
    quoteState.setState({ current: { quote: 'Original' } });

    loadQuote(copy);

    expect(quoteSlot(quoteState.getState(), copy).current).toMatchObject({ quote: '"Copy"' });
    expect(quoteState.getState().current).toEqual({ quote: 'Original' });
  });
});

describe('loadQuote', () => {
  it('shows the favourite quote first', () => {
    quoteState.setState({ favourite: { quote: '"Stay"', author: 'Ada' } });
    expect(loadQuote()).toMatchObject({ quote: '"Stay"', author: 'Ada' });
  });

  it('saves the shown quote as current', () => {
    setSetting('app.offlineMode', true);
    const quote = loadQuote();

    expect(quoteState.getState().current).toEqual(quote);
    expect(quoteState.getState().startTime).toBeGreaterThan(0);
  });
});

describe('prepareQuote', () => {
  const quotes = ['One', 'Two', 'Three', 'Four', 'Five'].map((quote) => ({ quote, author: 'Ada' }));

  it('chooses the quote that is shown next, without counting it as shown', () => {
    pack(quotes);

    for (let tab = 0; tab < 6; tab += 1) {
      const { recent } = quoteState.getState();
      const next = prepareQuote('quote');

      expect(prepareQuote('quote')).toEqual(next);
      expect(quoteState.getState().recent).toEqual(recent);
      expect(loadQuote()).toEqual(next);
      expect(quoteState.getState().prepared).toBeNull();
    }
  });

  it('chooses again when the quote is gone, and nothing without quotes', () => {
    pack(quotes.slice(0, 1));
    prepareQuote('quote');
    pack(quotes.slice(1, 2));
    expect(prepareQuote('quote')?.quote).toBe('"Two"');

    pack([]);
    expect(prepareQuote('quote')).toBeNull();
  });

  it('gives a second quote widget another quote', () => {
    pack(quotes.slice(0, 2));

    const copy = addWidget('quote');

    expect(prepareQuote(copy)?.quote).not.toBe(prepareQuote('quote')?.quote);
    expect(quoteSlot(quoteState.getState(), copy).prepared).toBeTruthy();
  });

  it('leaves a favourite alone', () => {
    pack(quotes);
    quoteState.setState({ favourite: { quote: '"Stay"', author: 'Ada' } });
    expect(prepareQuote('quote')).toBeNull();
  });
});

describe('editShownQuote', () => {
  const previous = { quote: 'Be kind', author: '' };

  beforeEach(() => {
    setSetting('quote.type', 'custom');
    setSetting('quote.custom', [previous]);
    loadQuote();
  });

  it('updates the quote on screen as it is edited', () => {
    editShownQuote(null, previous, { quote: 'Be kinder', author: 'Ada' });
    expect(quoteState.getState().current).toMatchObject({ quote: '"Be kinder"', author: 'Ada' });
  });

  it('leaves the screen alone when another quote is edited', () => {
    editShownQuote(null, { quote: 'Other', author: '' }, { quote: 'Changed', author: '' });
    expect(quoteState.getState().current).toMatchObject({ quote: '"Be kind"' });
  });

  it('hides a cleared quote and shows it again once it has text', () => {
    const empty = { quote: '', author: '' };

    setSetting('quote.custom', [empty]);
    editShownQuote(null, previous, empty);
    expect(quoteState.getState().current).toEqual({ noQuote: true });

    setSetting('quote.custom', [{ quote: 'B', author: '' }]);
    editShownQuote(null, empty, { quote: 'B', author: '' });
    expect(quoteState.getState().current).toMatchObject({ quote: '"B"' });
  });

  it('keeps a favourite quote as it was', () => {
    const favourite = quoteState.getState().current;

    quoteState.setState({ favourite });
    editShownQuote(null, previous, { quote: 'Changed', author: '' });
    expect(quoteState.getState().current).toEqual(favourite);
  });
});

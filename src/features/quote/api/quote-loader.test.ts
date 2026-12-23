import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { updateLibrary } from '@/features/marketplace/library';
import {
  getAuthorData,
  loadQuote,
  selectQuote,
  withAuthor,
} from '@/features/quote/api/quote-loader';
import { quoteSlot, quoteState } from '@/features/quote/state';
import { addWidget } from '@/features/widgets/api/items';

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

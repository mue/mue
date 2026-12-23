import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import {
  clearWikidataCache,
  fetchAuthorFromWikidata,
} from '@/features/quote/api/wikidata-author-fetcher';

const responses: Record<string, unknown> = {
  wbsearchentities: { search: [{ id: 'Q1' }] },
  'wbgetentities:Q1': {
    entities: {
      Q1: {
        claims: {
          P106: [
            { rank: 'normal', mainsnak: { datavalue: { value: { id: 'Q2' } } } },
            { rank: 'preferred', mainsnak: { datavalue: { value: { id: 'Q3' } } } },
          ],
          P18: [{ mainsnak: { datavalue: { value: 'Face.jpg' } } }],
        },
        sitelinks: { enwiki: { url: 'https://en.wikipedia.org/wiki/A' } },
        descriptions: { en: { value: 'A writer' } },
      },
    },
  },
  'wbgetentities:Q3': { entities: { Q3: { labels: { en: { value: 'poet' } } } } },
  query: { query: { pages: { 7: { imageinfo: [{ thumburl: 'https://img/face.jpg' }] } } } },
};

beforeEach(() => {
  resetStorage();

  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const params = new URL(url).searchParams;
      const action = params.get('action') ?? '';
      const key = action === 'wbgetentities' ? `${action}:${params.get('ids')}` : action;

      return Promise.resolve(new Response(JSON.stringify(responses[key] ?? {})));
    }),
  );
});

describe('fetchAuthorFromWikidata', () => {
  it('collects the preferred occupation, image and link, then caches them', async () => {
    const expected = {
      entityId: 'Q1',
      occupation: 'poet',
      imageUrl: 'https://img/face.jpg',
      wikipediaLink: 'https://en.wikipedia.org/wiki/A',
      description: 'A writer',
      imageLicense: 'Wikimedia Commons',
    };

    expect(await fetchAuthorFromWikidata('Ada', 'fr')).toEqual(expected);
    expect(await fetchAuthorFromWikidata('ADA', 'fr')).toEqual(expected);
    expect(fetch).toHaveBeenCalledTimes(4);

    clearWikidataCache();
    await fetchAuthorFromWikidata('Ada', 'fr');
    expect(fetch).toHaveBeenCalledTimes(8);
  });

  it('asks for the addresses of articles and tries again after a failure', async () => {
    vi.mocked(fetch).mockImplementationOnce(() => {
      return Promise.resolve(new Response('', { status: 429 }));
    });

    expect(await fetchAuthorFromWikidata('Ada')).toBeNull();
    expect((await fetchAuthorFromWikidata('Ada'))?.occupation).toBe('poet');

    const props = vi.mocked(fetch).mock.calls.map(([url]) => {
      return new URL(String(url)).searchParams.get('props');
    });

    expect(props).toContain('claims|sitelinks/urls|descriptions');
  });

  it('skips unknown authors', async () => {
    expect(await fetchAuthorFromWikidata('Unknown')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

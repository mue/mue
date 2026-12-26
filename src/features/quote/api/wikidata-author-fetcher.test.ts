import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import {
  clearWikidataCache,
  fetchAuthorFromWikidata,
  findPeople,
  titleFrom,
} from '@/features/quote/api/wikidata-author-fetcher';

const responses: Record<string, unknown> = {
  wbsearchentities: { search: [{ id: 'Q1' }] },
  'wbgetentities:Q1': {
    entities: {
      Q1: {
        claims: {
          P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }],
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
      occupation: 'Poet',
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
    expect((await fetchAuthorFromWikidata('Ada'))?.occupation).toBe('A writer');

    const props = vi.mocked(fetch).mock.calls.map(([url]) => {
      return new URL(String(url)).searchParams.get('props');
    });

    expect(props).toContain('claims|sitelinks/urls|descriptions');
  });

  it('skips unknown authors', async () => {
    expect(await fetchAuthorFromWikidata('Unknown')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('prefers a real person over a character of the same name', async () => {
    const entity = (id: string, kind: string, description: string) => ({
      entities: {
        [id]: {
          claims: { P31: [{ mainsnak: { datavalue: { value: { id: kind } } } }] },
          descriptions: { en: { value: description } },
        },
      },
    });

    const answers: Record<string, unknown> = {
      wbsearchentities: { search: [{ id: 'Q10' }, { id: 'Q11' }, { id: 'Q12' }] },
      'wbgetentities:Q10': entity('Q10', 'Q1114461', 'superhero'),
      'wbgetclaims:Q11': { claims: { P31: [] } },
      'wbgetclaims:Q12': {
        claims: { P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }] },
      },
      'wbgetentities:Q12': entity('Q12', 'Q5', 'member of the British royal family (1961–1997)'),
    };

    vi.mocked(fetch).mockImplementation((url) => {
      const params = new URL(String(url)).searchParams;
      const id = params.get('ids') ?? params.get('entity');
      const key = id ? `${params.get('action')}:${id}` : params.get('action')!;

      return Promise.resolve(new Response(JSON.stringify(answers[key] ?? {})));
    });

    expect(await fetchAuthorFromWikidata('Princess Diana')).toMatchObject({
      entityId: 'Q12',
      occupation: 'Member of the British royal family',
    });
  });

  const answerWith = (answers: Record<string, unknown>) => {
    vi.mocked(fetch).mockImplementation((url) => {
      const params = new URL(String(url)).searchParams;
      const key = [params.get('action'), params.get('ids')].filter(Boolean).join(':');

      return Promise.resolve(new Response(JSON.stringify(answers[key] ?? {})));
    });
  };

  const first = (kind: string) => ({
    entities: {
      Q1: {
        claims: { P31: [{ mainsnak: { datavalue: { value: { id: kind } } } }] },
        descriptions: { en: { value: 'something' } },
      },
    },
  });

  it.each([
    ['a city', 'megacity', null],
    ['a character', 'fictional character', { entityId: 'Q1' }],
  ])('finds %s only when it could say something', async (_name, kind, expected) => {
    answerWith({
      wbsearchentities: { search: [{ id: 'Q1' }] },
      'wbgetentities:Q1': first('Q9'),
      'wbgetentities:Q9': { entities: { Q9: { labels: { en: { value: kind } } } } },
    });

    const found = await fetchAuthorFromWikidata('Mum');

    expect(found && { entityId: found.entityId }).toEqual(expected);
  });

  it('asks for the person someone chose, and for nobody when it is just a name', async () => {
    expect((await fetchAuthorFromWikidata('Ada', 'en', 'Q1'))?.entityId).toBe('Q1');
    expect(String(vi.mocked(fetch).mock.calls[0]![0])).toContain('ids=Q1');

    vi.mocked(fetch).mockClear();
    expect(await fetchAuthorFromWikidata('Ada', 'en', 'none')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('lists people of the same name in order, with what they do', async () => {
    answerWith({
      query: {
        query: {
          pages: {
            2: { title: 'Q2', index: 2, entityterms: { label: ['Ada B'] } },
            1: {
              title: 'Q1',
              index: 1,
              entityterms: { label: ['Ada'], description: ['poet (1900–1950)'] },
              thumbnail: { source: 'https://img/ada.jpg' },
            },
          },
        },
      },
    });

    expect(await findPeople('Ada')).toEqual([
      { id: 'Q1', name: 'Ada', about: 'Poet', image: 'https://img/ada.jpg' },
      { id: 'Q2', name: 'Ada B', about: null, image: null },
    ]);
  });
});

it.each([
  ['American basketball coach (1910–2010)', 'American basketball coach'],
  [
    'member of the British royal family and Princess of Wales (1961–1997)',
    'Member of the British royal family',
  ],
  ['Trinidad and Tobago cricketer', 'Trinidad and Tobago cricketer'],
  [
    'Prime Minister of Trinidad and Tobago, historian and politician',
    'Prime Minister of Trinidad and Tobago',
  ],
  [
    'longest-serving Prime Minister of Trinidad and Tobago',
    'Longest-serving Prime Minister of Trinidad and Tobago',
  ],
  ['British statesman, soldier and writer', 'British statesman, soldier and writer'],
  ['American author, poet and civil rights activist', 'American author'],
  ['president of the United States from 1861 to 1865', 'President of the United States'],
  [
    'British mathematician, considered to be the first computer programmer',
    'British mathematician',
  ],
  ['a very long description without anything to cut it at that goes on and on', null],
  [undefined, null],
])('turns "%s" into a title', (description, title) => {
  expect(titleFrom(description)).toBe(title);
});

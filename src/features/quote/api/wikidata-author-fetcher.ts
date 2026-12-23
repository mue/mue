import { fetchJSON } from '@/lib/query';
import { createPersistedStore } from '@/lib/storage/persisted';

export type WikidataAuthor = {
  entityId: string;
  occupation: string | null;
  imageUrl: string | null;
  wikipediaLink: string | null;
  description?: string;
  imageLicense: string | null;
};

type Cached = { timestamp: number; data: WikidataAuthor | null };
type Claim = { rank?: string; mainsnak?: { datavalue?: { value?: any } } };
type Labels = Record<string, { value?: string } | undefined>;

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;

const wikidataCache = createPersistedStore('cache:wikidata', {
  entries: {} as Record<string, Cached>,
});

const RANK_ORDER: Record<string, number> = { preferred: 0, normal: 1, deprecated: 2 };

async function query(api: string, params: Record<string, string>) {
  const search = new URLSearchParams({ ...params, format: 'json', origin: '*' });

  return fetchJSON<any>(`${api}?${search}`);
}

const label = (labels: Labels | undefined, language: string) => {
  return labels?.[language]?.value || labels?.en?.value;
};

const cacheKey = (author: string, language: string) => `${author.toLowerCase()}_${language}`;

function getCached(author: string, language: string) {
  const cached = wikidataCache.getState().entries[cacheKey(author, language)];

  if (!cached || Date.now() - cached.timestamp > CACHE_EXPIRY) {
    return undefined;
  }

  return cached.data;
}

function cache(author: string, language: string, data: WikidataAuthor | null) {
  wikidataCache.setState((state) => {
    const entries = Object.entries({
      ...state.entries,
      [cacheKey(author, language)]: { timestamp: Date.now(), data },
    })
      .sort(([, a], [, b]) => b.timestamp - a.timestamp)
      .slice(0, MAX_CACHE_ENTRIES);

    return { entries: Object.fromEntries(entries) };
  });
}

async function searchAuthorEntity(author: string, language: string) {
  try {
    const data = await query(WIKIDATA_API, {
      action: 'wbsearchentities',
      search: author,
      language,
      limit: '1',
      type: 'item',
    });

    return (data.search?.[0]?.id as string | undefined) ?? null;
  } catch (error) {
    console.error('Error searching Wikidata author:', error);
    return null;
  }
}

async function topOccupation(claims: Record<string, Claim[]> | undefined, language: string) {
  const occupations = (claims?.P106 ?? [])
    .filter((claim) => claim.mainsnak?.datavalue?.value?.id)
    .map((claim) => ({
      id: claim.mainsnak!.datavalue!.value.id as string,
      rank: claim.rank || 'normal',
    }))
    .sort((a, b) => (RANK_ORDER[a.rank] ?? 1) - (RANK_ORDER[b.rank] ?? 1));

  const top = occupations[0];

  if (!top) {
    return null;
  }

  try {
    const data = await query(WIKIDATA_API, {
      action: 'wbgetentities',
      ids: top.id,
      props: 'labels',
      languages: `${language}|en`,
    });

    return label(data.entities?.[top.id]?.labels, language) || null;
  } catch (error) {
    console.error('Error extracting occupations:', error);
    return null;
  }
}

async function commonsImageUrl(filename: string) {
  try {
    const data = await query(COMMONS_API, {
      action: 'query',
      titles: `File:${filename}`,
      prop: 'imageinfo',
      iiprop: 'url',
      iiurlwidth: '300',
    });

    const pages = data.query?.pages;

    if (!pages) {
      return null;
    }

    const info = pages[Object.keys(pages)[0] as string]?.imageinfo?.[0];

    return (info?.thumburl || info?.url || null) as string | null;
  } catch (error) {
    console.error('Error fetching Commons image URL:', error);
    return null;
  }
}

function wikipediaLink(sitelinks: Record<string, { url?: string }> | undefined, language: string) {
  return sitelinks?.[`${language}wiki`]?.url ?? sitelinks?.enwiki?.url ?? null;
}

export async function fetchAuthorFromWikidata(author: string, language = 'en') {
  if (!author || author === 'Unknown') {
    return null;
  }

  const cached = getCached(author, language);

  if (cached !== undefined) {
    return cached;
  }

  try {
    const entityId = await searchAuthorEntity(author, language);

    if (!entityId) {
      cache(author, language, null);
      return null;
    }

    const data = await query(WIKIDATA_API, {
      action: 'wbgetentities',
      ids: entityId,
      props: 'claims|sitelinks|descriptions',
      languages: `${language}|en`,
    });

    const entity = data.entities?.[entityId];

    if (!entity) {
      cache(author, language, null);
      return null;
    }

    const occupation = await topOccupation(entity.claims, language);
    const filename = entity.claims.P18?.[0]?.mainsnak?.datavalue?.value;
    const imageUrl = filename ? await commonsImageUrl(filename) : null;

    const result: WikidataAuthor = {
      entityId,
      occupation,
      imageUrl,
      wikipediaLink: wikipediaLink(entity.sitelinks, language),
      description: label(entity.descriptions, language),
      imageLicense: imageUrl ? 'Wikimedia Commons' : null,
    };

    cache(author, language, result);
    return result;
  } catch (error) {
    console.error('Error fetching author from Wikidata:', error);
    return null;
  }
}

export function clearWikidataCache() {
  wikidataCache.reset();
}

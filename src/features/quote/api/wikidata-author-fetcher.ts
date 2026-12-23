import { safeParseJSON } from '@/lib/json-storage';
import { rawSettingKeys, removeRawSetting, setRawSetting } from '@/lib/settings';

export type WikidataAuthor = {
  entityId: string;
  occupation: string | null;
  imageUrl: string | null;
  wikipediaLink: string | null;
  description?: string;
  imageLicense: string | null;
};

type Cached = { timestamp?: number; data: WikidataAuthor | null };
type Claim = { rank?: string; mainsnak?: { datavalue?: { value?: any } } };
type Labels = Record<string, { value?: string } | undefined>;

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const CACHE_PREFIX = 'wikidataAuthor_';
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const RANK_ORDER: Record<string, number> = { preferred: 0, normal: 1, deprecated: 2 };

const cacheKey = (author: string, language: string) =>
  `${CACHE_PREFIX}${author.toLowerCase()}_${language}`;
const cacheKeys = () => rawSettingKeys().filter((key) => key.startsWith(CACHE_PREFIX));

async function query(api: string, params: Record<string, string>) {
  const search = new URLSearchParams({ ...params, format: 'json', origin: '*' });
  return (await fetch(`${api}?${search}`)).json();
}

const label = (labels: Labels | undefined, language: string) =>
  labels?.[language]?.value || labels?.en?.value;

function pruneCache() {
  const entries = cacheKeys()
    .map((key) => ({ key, timestamp: safeParseJSON<Cached>(key)?.timestamp || 0 }))
    .sort((a, b) => a.timestamp - b.timestamp);
  for (const entry of entries.slice(0, Math.max(0, entries.length - MAX_CACHE_ENTRIES))) {
    removeRawSetting(entry.key);
  }
}

function getCached(author: string, language: string) {
  const key = cacheKey(author, language);
  const cached = safeParseJSON<Cached>(key);
  if (!cached) return null;
  if (cached.timestamp && Date.now() - cached.timestamp > CACHE_EXPIRY) {
    removeRawSetting(key);
    return null;
  }
  return cached.data;
}

function cache(author: string, language: string, data: WikidataAuthor | null) {
  setRawSetting(cacheKey(author, language), JSON.stringify({ timestamp: Date.now(), data }));
  pruneCache();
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
  if (!top) return null;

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
    if (!pages) return null;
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
  if (!author || author === 'Unknown') return null;

  const cached = getCached(author, language);
  if (cached) return cached;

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
  for (const key of cacheKeys()) removeRawSetting(key);
}

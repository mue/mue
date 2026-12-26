import { fetchJSON } from '@/lib/query';
import { createPersistedStore } from '@/lib/storage/persisted';

import { JUST_A_NAME } from '@/features/quote/settings';

export type Person = { id: string; name: string; about: string | null; image: string | null };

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
type Claims = Record<string, Claim[]> | undefined;
type Labels = Record<string, { value?: string } | undefined>;

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const LONGEST_TITLE = 60;
const COMFORTABLE_TITLE = 40;
const YEARS = /\s(?:from|between|since|until)\s\d.*$/;
const PERSON = 'Q5';
const MOST_PEOPLE = 6;
const LIKE_A_PERSON =
  /\b(?:character|fictional|human|person|figure|deity|god|goddess|band|duo|trio|ensemble|musical group)\b/i;

const wikidataCache = createPersistedStore('cache:authors', {
  entries: {} as Record<string, Cached>,
});

const RANK_ORDER: Record<string, number> = { preferred: 0, normal: 1, deprecated: 2 };

async function query(api: string, params: Record<string, string>) {
  const search = new URLSearchParams({ ...params, format: 'json', origin: '*' });

  const answer = await fetchJSON<any>(`${api}?${search}`);

  if (answer.error) {
    throw new Error(`Wikidata: ${answer.error.code}`);
  }

  return answer;
}

const label = (labels: Labels | undefined, language: string) => {
  return labels?.[language]?.value || labels?.en?.value;
};

const cacheKey = (author: string, language: string) => `${author.toLowerCase()}_${language}`;

export function knownFromWikidata(author: string, language = 'en', person?: string) {
  return person === JUST_A_NAME ? null : getCached(person ?? author, language);
}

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

const isName = (word = '') => /^\p{Lu}/u.test(word);

function beforeAnd(title: string) {
  const words = title.split(' ');

  const at = words.findIndex((word, index) => {
    return word === 'and' && index > 1 && !(isName(words[index - 1]) && isName(words[index + 1]));
  });

  return at === -1 ? title : words.slice(0, at).join(' ');
}

function shorten(title: string) {
  if (title.length <= COMFORTABLE_TITLE) {
    return title;
  }

  const timeless = title.replace(YEARS, '');

  if (timeless.length <= COMFORTABLE_TITLE) {
    return timeless;
  }

  const [first = '', ...others] = timeless.split(/[,;]/);

  return others.length > 0 ? first.trim() : beforeAnd(timeless);
}

export function titleFrom(description: string | undefined) {
  const whole = description?.replace(/\s*\([^)]*\)/g, '').trim() ?? '';
  const title = shorten(whole);

  if (!title || title.length > LONGEST_TITLE) {
    return null;
  }

  return title[0]!.toLocaleUpperCase() + title.slice(1);
}

async function findEntities(author: string, language: string) {
  const data = await query(WIKIDATA_API, {
    action: 'wbsearchentities',
    search: author,
    language,
    limit: '5',
    type: 'item',
  });

  return ((data.search ?? []) as { id: string }[]).map(({ id }) => id);
}

const isPerson = (claims: Claims) => {
  return claims?.P31?.some((claim) => claim.mainsnak?.datavalue?.value?.id === PERSON) ?? false;
};

async function firstPerson(ids: string[]) {
  for (const id of ids) {
    const data = await query(WIKIDATA_API, {
      action: 'wbgetclaims',
      entity: id,
      property: 'P31',
    });

    if (isPerson(data.claims)) {
      return id;
    }
  }

  return null;
}

async function canSpeak(claims: Claims) {
  const kinds = (claims?.P31 ?? []).flatMap((claim) => claim.mainsnak?.datavalue?.value?.id ?? []);

  if (!kinds.length) {
    return false;
  }

  const data = await query(WIKIDATA_API, {
    action: 'wbgetentities',
    ids: kinds.join('|'),
    props: 'labels',
    languages: 'en',
  });

  return kinds.some((id: string) =>
    LIKE_A_PERSON.test(label(data.entities?.[id]?.labels, 'en') ?? ''),
  );
}

async function fetchEntity(id: string, language: string) {
  const data = await query(WIKIDATA_API, {
    action: 'wbgetentities',
    ids: id,
    props: 'claims|sitelinks/urls|descriptions',
    languages: `${language}|en`,
  });

  return data.entities?.[id];
}

async function findAuthor(author: string, language: string) {
  const [first, ...others] = await findEntities(author, language);

  if (!first) {
    return null;
  }

  const entity = await fetchEntity(first, language);

  if (!entity || isPerson(entity.claims)) {
    return entity && { id: first, entity };
  }

  const person = await firstPerson(others);

  if (person) {
    return { id: person, entity: await fetchEntity(person, language) };
  }

  return (await canSpeak(entity.claims)) ? { id: first, entity } : null;
}

async function topOccupation(claims: Claims, language: string) {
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

    return titleFrom(label(data.entities?.[top.id]?.labels, language));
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

export async function lookUpAuthor(author: string, language = 'en', person?: string) {
  if (!author || author === 'Unknown' || person === JUST_A_NAME) {
    return null;
  }

  const key = person ?? author;
  const cached = getCached(key, language);

  if (cached !== undefined) {
    return cached;
  }

  const found = person
    ? { id: person, entity: await fetchEntity(person, language) }
    : await findAuthor(author, language);

  if (!found?.entity) {
    cache(key, language, null);
    return null;
  }

  const { id: entityId, entity } = found;

  const described = titleFrom(entity.descriptions?.[language]?.value);
  const occupation = described ?? (await topOccupation(entity.claims, language));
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

  cache(key, language, result);
  return result;
}

export async function fetchAuthorFromWikidata(author: string, language = 'en', person?: string) {
  try {
    return await lookUpAuthor(author, language, person);
  } catch (error) {
    console.error('Error fetching author from Wikidata:', error);
    return null;
  }
}

let line: Promise<unknown> = Promise.resolve();

export function lookUpInTurn(...author: Parameters<typeof lookUpAuthor>) {
  const next = line.then(() => lookUpAuthor(...author));

  line = next.catch(() => {});
  return next;
}

type FoundPage = {
  title: string;
  index: number;
  entityterms?: { label?: string[]; description?: string[] };
  thumbnail?: { source?: string };
};

export async function findPeople(name: string, language = 'en'): Promise<Person[]> {
  const data = await query(WIKIDATA_API, {
    action: 'query',
    generator: 'search',
    gsrsearch: `${name} haswbstatement:P31=${PERSON}`,
    gsrlimit: String(MOST_PEOPLE),
    prop: 'entityterms|pageimages',
    wbetterms: 'label|description',
    wbetlanguage: language,
    uselang: language,
    piprop: 'thumbnail',
    pithumbsize: '96',
  });

  return (Object.values(data.query?.pages ?? {}) as FoundPage[])
    .toSorted((a, b) => a.index - b.index)
    .map(({ title, entityterms, thumbnail }) => ({
      id: title,
      name: entityterms?.label?.[0] ?? name,
      about: titleFrom(entityterms?.description?.[0]),
      image: thumbnail?.source ?? null,
    }));
}

export function clearWikidataCache() {
  wikidataCache.reset();
}

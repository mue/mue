import { API_URL } from '@/config/constants';
import { fetchJSON } from '@/lib/query';

const ADDRESS = `${API_URL}/images/unsplash`;
const LINK = /unsplash\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?collections\/([\w-]+)/i;

export type Topic = {
  slug: string;
  title: string;
  total_photos?: number;
  media_types?: string[];
  ends_at?: string | null;
  cover_photo?: { urls: { small: string } } | null;
};

export const photoTopics = (topics: Topic[]) => {
  return topics.filter(({ media_types = ['photo'], ends_at }) => {
    return media_types.includes('photo') && !(ends_at && Date.parse(ends_at) < Date.now());
  });
};

export type Collection = {
  id: string;
  title: string;
  count: number;
  cover: string | null;
  colour: string | null;
  author: string | null;
};

export const collectionFromLink = (text: string) => LINK.exec(text)?.[1] ?? null;

export const listOf = (stored: string | undefined) => {
  return (stored ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
};

export const fetchTopics = (signal: AbortSignal) => {
  return fetchJSON<Topic[]>(`${ADDRESS}/topics`, { signal });
};

export const fetchCollection = (id: string, signal: AbortSignal) => {
  return fetchJSON<Collection>(`${ADDRESS}/collections/${encodeURIComponent(id)}`, { signal });
};

export async function findCollections(text: string, signal: AbortSignal) {
  const linked = collectionFromLink(text);

  if (linked) {
    return [await fetchCollection(linked, signal)];
  }

  return fetchJSON<Collection[]>(`${ADDRESS}/collections?query=${encodeURIComponent(text)}`, {
    signal,
  });
}

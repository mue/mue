import type { Photo } from '@/features/background/api/packs/photo-pack-api';
import type { MarketplaceItem } from '@/features/marketplace/types';

const MAX_PHOTOS = 50;

const valueAt = (item: unknown, path: string): unknown => {
  if (item instanceof Element) {
    return item.getElementsByTagName(path)[0]?.textContent;
  }

  return path.split('.').reduce<unknown>((value, key) => {
    return typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)[key]
      : undefined;
  }, item);
};

const fill = (template: string, item: unknown) => {
  return template.replace(/\{([^{}]+)\}/g, (_match, path: string) => {
    const value = valueAt(item, path);

    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  });
};

const plainText = (html: string) => {
  const page = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, ' '), 'text/html');

  return page.body.textContent.replace(/\s+/g, ' ').trim() || undefined;
};

const secureAddress = (value: string) => {
  const address = value.trim();

  return address.startsWith('https://') && URL.canParse(address) ? address : undefined;
};

function itemsIn(answer: string, type: string, list: string): unknown[] {
  if (type.includes('xml')) {
    return [...new DOMParser().parseFromString(answer, 'text/xml').getElementsByTagName(list)];
  }

  const items = valueAt(JSON.parse(answer), list);

  return Array.isArray(items) ? items : [];
}

export async function fetchMappedPhotos(
  { api_endpoint = '', photo_map: map }: MarketplaceItem,
  settings: URLSearchParams,
): Promise<Photo[]> {
  if (!map) {
    return [];
  }

  const date = new Date().toISOString().slice(0, 10);
  const endpoint = new URL(fill(api_endpoint, { date }));

  settings.forEach((value, key) => endpoint.searchParams.set(key, value));

  const response = await fetch(endpoint);

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const type = response.headers.get('content-type') ?? '';
  const items = itemsIn(await response.text(), type, map.list);

  return items.slice(0, map.take ?? MAX_PHOTOS).flatMap((item) => {
    const url = secureAddress(fill(map.url, item));

    return url
      ? [
          {
            url: { default: url },
            photographer: plainText(fill(map.photographer, item)),
            description: plainText(fill(map.description ?? '', item)),
            photo_page: secureAddress(fill(map.photo_page ?? '', item)),
          },
        ]
      : [];
  });
}

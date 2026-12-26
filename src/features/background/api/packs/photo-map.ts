import type { Photo } from '@/features/background/api/packs/photo';
import type { MarketplaceItem, PhotoMap } from '@/features/marketplace/types';

const MAX_PHOTOS = 50;
const COLOUR = /^#[\da-f]{6}$/i;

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

const filled = (templates: Record<string, string>, item: unknown) => {
  return Object.entries(templates)
    .map(([name, template]) => [name, fill(template, item)] as const)
    .filter(([, value]) => value !== '');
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

function photosIn(items: unknown[], map: PhotoMap): Photo[] {
  return items.flatMap((item) => {
    const url = secureAddress(fill(map.url, item));
    const colour = fill(map.colour ?? '', item);

    return url
      ? [
          {
            url: { default: url },
            photographer: plainText(fill(map.photographer, item)),
            photographer_page: secureAddress(fill(map.photographer_page ?? '', item)),
            description: plainText(fill(map.description ?? '', item)),
            photo_page: secureAddress(fill(map.photo_page ?? '', item)),
            ...(COLOUR.test(colour) && { colour }),
          },
        ]
      : [];
  });
}

export async function fetchMappedPhotos(
  { api_endpoint = '' }: MarketplaceItem,
  map: PhotoMap,
  settings: Record<string, string>,
) {
  const ask = async (page: number) => {
    const date = new Date().toISOString().slice(0, 10);
    const values = { ...settings, date, page };

    const endpoint = new URL(fill(api_endpoint, { date }));
    const params = map.params ? filled(map.params, values) : Object.entries(settings);

    params.forEach(([name, value]) => endpoint.searchParams.set(name, value));

    const response = await fetch(endpoint, {
      headers: Object.fromEntries(filled(map.headers ?? {}, values)),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const type = response.headers.get('content-type') ?? '';
    const items = itemsIn(await response.text(), type, map.list);

    return photosIn(items.slice(0, map.take ?? MAX_PHOTOS), map);
  };

  const page = Math.ceil(Math.random() * (map.pages ?? 1)) || 1;
  const photos = page > 1 ? await ask(page).catch(() => []) : [];

  return photos.length ? photos : ask(1);
}

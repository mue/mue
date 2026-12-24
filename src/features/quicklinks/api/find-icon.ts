import { queryOptions } from '@tanstack/react-query';

import { iconState } from '@/features/quicklinks/state';

const DAY = 24 * 60 * 60 * 1000;
const KEEP_FOUND = 30 * DAY;
const KEEP_MISSING = DAY;
const MOST_KEPT = 300;
const PROBE_TIMEOUT = 6000;

const SHARP = 48;
const USABLE = 32;
const PLACEHOLDER = 16;

const PRODUCT_ICONS = 'https://ssl.gstatic.com/images/branding/product/2x';

const GOOGLE_APPS: [address: string, icon: string][] = [
  ['docs.google.com/spreadsheets', 'sheets_2020q4'],
  ['docs.google.com/presentation', 'slides_2020q4'],
  ['docs.google.com/forms', 'forms_2020q4'],
  ['docs.google.com', 'docs_2020q4'],
  ['google.com/maps', 'maps'],
];

type Probe = { url: string; width: number };

export function originOf(address: string) {
  const full = /^[a-z][a-z\d+.-]*:\/\//i.test(address) ? address : `https://${address}`;

  try {
    const { protocol, origin } = new URL(full.trim());

    return protocol === 'http:' || protocol === 'https:' ? origin : null;
  } catch {
    return null;
  }
}

const isLocal = (hostname: string) => {
  return !hostname.includes('.') || /^[\d.]+$|^\[|\.(local|lan|home|internal)$/.test(hostname);
};

const otherHost = (origin: string) => {
  const url = new URL(origin);

  url.hostname = url.hostname.startsWith('www.') ? url.hostname.slice(4) : `www.${url.hostname}`;

  return url.origin;
};

function googleApp(address: string) {
  const bare = address.trim().replace(/^(https?:\/\/)?(www\.)?/i, '');
  const app = GOOGLE_APPS.find(([start]) => bare.startsWith(start));

  return app ? `${PRODUCT_ICONS}/${app[1]}_48dp.png` : null;
}

export function measure(url: string): Promise<Probe | null> {
  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => finish(null), PROBE_TIMEOUT);

    function finish(result: Probe | null) {
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      resolve(result);
    }

    image.referrerPolicy = 'no-referrer';
    image.onload = () => finish({ url, width: image.naturalWidth || SHARP });
    image.onerror = () => finish(null);
    image.src = url;
  });
}

async function fromSite(origin: string, probe: typeof measure) {
  const [favicon, touch] = await Promise.all([
    probe(`${origin}/favicon.ico`),
    probe(`${origin}/apple-touch-icon.png`),
  ]);

  return favicon && favicon.width >= SHARP ? favicon : (touch ?? favicon);
}

export async function findIcon(address: string, probe = measure): Promise<string | null> {
  const origin = originOf(address);

  if (!origin) {
    return null;
  }

  const app = googleApp(address);

  if (app) {
    return app;
  }

  const own = await fromSite(origin, probe);

  if (own && own.width >= SHARP) {
    return own.url;
  }

  if (isLocal(new URL(origin).hostname)) {
    return own?.url ?? null;
  }

  const lookup = await probe(
    `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&size=128&url=${encodeURIComponent(origin)}`,
  );

  if (lookup && lookup.width > (own?.width ?? PLACEHOLDER)) {
    return lookup.url;
  }

  if (own) {
    return own.url;
  }

  const other = await fromSite(otherHost(origin), probe);

  return other && other.width >= USABLE ? other.url : null;
}

function remember(origin: string, url: string | null) {
  const { found } = iconState.getState();
  const newest = Object.entries({ ...found, [origin]: { url, checked: Date.now() } })
    .sort(([, a], [, b]) => b.checked - a.checked)
    .slice(0, MOST_KEPT);

  iconState.setState({ found: Object.fromEntries(newest) });
}

const keyOf = (address: string) => googleApp(address) ?? originOf(address) ?? '';

export function rememberedIcon(address: string) {
  const entry = iconState.getState().found[keyOf(address)];
  const keep = entry?.url ? KEEP_FOUND : KEEP_MISSING;

  return entry && Date.now() - entry.checked < keep ? entry : undefined;
}

export const iconQuery = (address: string) => {
  const key = keyOf(address);
  const remembered = rememberedIcon(address);

  return queryOptions({
    queryKey: ['icon', key],
    queryFn: async () => {
      const url = await findIcon(address);

      if (navigator.onLine) {
        remember(key, url);
      }

      return url;
    },
    initialData: remembered?.url,
    initialDataUpdatedAt: remembered?.checked,
    enabled: key !== '',
    staleTime: Infinity,
    retry: false,
  });
};

export function forgetIcon(address: string) {
  const { [keyOf(address)]: _, ...found } = iconState.getState().found;

  iconState.setState({ found });
}

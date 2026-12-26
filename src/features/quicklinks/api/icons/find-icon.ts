const PROBE_TIMEOUT = 6000;

const SHARP = 48;
const USABLE = 32;

const FINDER = 'https://icons.duckduckgo.com/ip3';
const FINDER_PLACEHOLDER = 48;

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

function measure(url: string): Promise<Probe | null> {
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
    image.onload = () => finish({ url, width: image.naturalWidth || Infinity });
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

async function fromFinder(hostname: string, probe: typeof measure) {
  const icon = await probe(`${FINDER}/${hostname}.ico`);

  return icon?.width === FINDER_PLACEHOLDER ? null : icon;
}

export async function findIcon(origin: string, probe = measure): Promise<string | null> {
  const { hostname } = new URL(origin);
  const own = await fromSite(origin, probe);

  if (own && (own.width >= SHARP || isLocal(hostname))) {
    return own.url;
  }

  if (isLocal(hostname)) {
    return null;
  }

  const found = await fromFinder(hostname, probe);

  if (found && found.width > (own?.width ?? 0)) {
    return found.url;
  }

  if (own) {
    return own.url;
  }

  const other = await fromSite(otherHost(origin), probe);

  return other && other.width >= USABLE ? other.url : null;
}

import { getSetting } from '@/lib/settings';

const PROXY = 'https://proxy.duckduckgo.com/iu/?u=';
const ALWAYS_PROXIED = ['i.imgur.com', 'imgur.com'];
const VIDEO = /\.(mp4|gifv|webm|ogg)$/i;

export const isProxied = (url: string) => url.startsWith(PROXY);

function needsProxy(url: string) {
  if (!URL.canParse(url) || isProxied(url)) {
    return false;
  }

  const { protocol, hostname, pathname } = new URL(url);

  if (!/^https?:$/.test(protocol) || VIDEO.test(pathname)) {
    return false;
  }

  return ALWAYS_PROXIED.includes(hostname) || getSetting('app.imageProxy');
}

export function getProxiedImageUrl(url: string): string;
export function getProxiedImageUrl(url: string | undefined): string | undefined;

export function getProxiedImageUrl(url: string | undefined) {
  return url && needsProxy(url) ? `${PROXY}${encodeURIComponent(url)}` : url;
}

export function withoutProxy(url: string) {
  return isProxied(url) ? (new URL(url).searchParams.get('u') ?? url) : url;
}

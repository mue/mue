export function getProxiedImageUrl(url: string): string;
export function getProxiedImageUrl(url: string | undefined): string | undefined;
export function getProxiedImageUrl(url: string | undefined) {
  if (!url || localStorage.getItem('marketplaceDDGProxy') !== 'true') return url;
  return `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(url)}`;
}

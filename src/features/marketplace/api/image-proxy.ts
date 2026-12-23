import { getRawSetting } from '@/lib/settings';
export function getProxiedImageUrl(url: string): string;
export function getProxiedImageUrl(url: string | undefined): string | undefined;
export function getProxiedImageUrl(url: string | undefined) {
  if (!url || getRawSetting('marketplaceDDGProxy') !== 'true') return url;
  return `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(url)}`;
}

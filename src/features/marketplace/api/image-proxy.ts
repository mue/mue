import { getSetting } from '@/lib/settings';

export function getProxiedImageUrl(url: string): string;
export function getProxiedImageUrl(url: string | undefined): string | undefined;

export function getProxiedImageUrl(url: string | undefined) {
  if (!url || !getSetting('app.imageProxy')) {
    return url;
  }

  return `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(url)}`;
}

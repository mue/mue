import { useEffect, useState } from 'react';
import { API_URL } from '@/config/constants';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { getRawSetting, setRawSetting } from '@/lib/settings';

const hour = 60 * 60 * 1000;

const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(getRawSetting(key) ?? '') ?? fallback;
  } catch {
    return fallback;
  }
};

const cached = (key: string) => {
  const stamp = Number(getRawSetting(`${key}_timestamp`));
  const items = read<unknown>(key, null);
  return stamp && Date.now() - stamp < hour && Array.isArray(items)
    ? (items as MarketplaceItem[])
    : null;
};

export function useSuggestedPacks(category: string, limit = 4, minToShow = 2) {
  const [trending, setTrending] = useState<MarketplaceItem[] | null>(null);
  const [installed, setInstalled] = useState(0);
  const key = `suggested_${category}`;

  useEffect(() => {
    if (getRawSetting('offlineMode') === 'true') return;
    const controller = new AbortController();

    const load = async () => {
      const hit = cached(key);
      if (hit) {
        setTrending(hit);
        return;
      }
      try {
        const response = await fetch(
          `${API_URL}/marketplace/trending?limit=${limit + 4}&category=${category}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error(`API responded with status ${response.status}`);
        const items: MarketplaceItem[] = (await response.json()).data || [];
        try {
          setRawSetting(key, JSON.stringify(items));
          setRawSetting(`${key}_timestamp`, Date.now().toString());
        } catch (error) {
          console.warn('Failed to cache suggestions:', error);
        }
        setTrending(items);
      } catch (error) {
        if (!controller.signal.aborted) console.error('Failed to fetch suggested packs:', error);
      }
    };

    load();
    return () => controller.abort();
  }, [key, category, limit, installed]);

  useEffect(() => {
    const refresh = () => setInstalled((count) => count + 1);
    window.addEventListener('installedAddonsChanged', refresh);
    return () => window.removeEventListener('installedAddonsChanged', refresh);
  }, []);

  if (!trending) return null;
  const ids = new Set(read<MarketplaceItem[]>('installed', []).map((item) => item.id));
  const available = trending.filter((item) => !ids.has(item.id));
  return available.length >= minToShow ? available.slice(0, limit) : null;
}

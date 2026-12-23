import type { MarketplaceItem } from '@/features/marketplace/types';
import { getRawSetting, setRawSetting } from '@/lib/settings';

export type Pack = MarketplaceItem;
export type InstallResult = { refresh?: () => void };

export type PackHandler = {
  install: (pack: Pack, context: { isNewInstall: boolean; installed: Pack[] }) => InstallResult;
  uninstall: (pack: Pack, context: { name: string; installed: Pack[] }) => InstallResult;
};

export const readJSON = <T>(key: string, fallback: T): T => {
  const raw = getRawSetting(key);
  return raw ? ((JSON.parse(raw) as T | null) ?? fallback) : fallback;
};

export const writeJSON = (key: string, value: unknown) => setRawSetting(key, JSON.stringify(value));

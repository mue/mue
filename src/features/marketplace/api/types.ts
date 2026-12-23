import type { MarketplaceItem } from '@/features/marketplace/types';

export type Pack = MarketplaceItem;
export type InstallResult = { refreshEvent: string | null };

export type PackHandler = {
  install: (pack: Pack, context: { isNewInstall: boolean; installed: Pack[] }) => InstallResult;
  uninstall: (pack: Pack, context: { name: string; installed: Pack[] }) => InstallResult;
};

export const readJSON = <T>(key: string, fallback: T): T => {
  const raw = localStorage.getItem(key);
  return raw ? ((JSON.parse(raw) as T | null) ?? fallback) : fallback;
};

export const writeJSON = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));

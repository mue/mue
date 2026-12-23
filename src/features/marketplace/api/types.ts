import type { MarketplaceItem } from '@/features/marketplace/types';

export type Pack = MarketplaceItem;
type InstallResult = { refresh?: () => void };

export type PackHandler = {
  install: (pack: Pack, context: { installed: Pack[] }) => InstallResult;
  uninstall: (pack: Pack, context: { name: string; installed: Pack[] }) => InstallResult;
};

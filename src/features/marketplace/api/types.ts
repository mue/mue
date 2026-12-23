import type { MarketplaceItem } from '@/features/marketplace/types';

export type Pack = MarketplaceItem;

export type PackHandler = {
  install: (pack: Pack, context: { enabled: boolean }) => { show?: () => void; waiting?: boolean };
  uninstall: (pack: Pack) => (() => void) | undefined;
};

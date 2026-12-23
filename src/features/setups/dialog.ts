import type { Dropped, Setup, SetupWidget } from '@mue/widget-kit/setup';

import type { MarketplaceItem } from '@/features/marketplace/types';

export type SetupDialog =
  | { kind: 'link'; text?: string }
  | { kind: 'use'; pack: MarketplaceItem; setup?: Setup; dropped?: Dropped[] }
  | { kind: 'add'; widgets: SetupWidget[]; name?: string; dropped?: Dropped[] }
  | { kind: 'share'; widget?: string };

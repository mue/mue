import type { Problem } from '@mue/widget-kit/recipe';
import type { Dropped, Setup, SetupWidget } from '@mue/widget-kit/setup';

import type { MarketplaceItem } from '@/features/marketplace/types';

export type SetupDialog =
  | { kind: 'link'; text?: string }
  | { kind: 'use'; pack: MarketplaceItem; setup?: Setup; dropped?: Dropped[] }
  | { kind: 'add'; widgets: SetupWidget[]; name?: string; dropped?: Dropped[] }
  | {
      kind: 'widget';
      pack: MarketplaceItem;
      before?: MarketplaceItem;
      notes?: Problem[];
      onAdded?: (id: string) => void;
    }
  | { kind: 'pack'; item: MarketplaceItem; update?: string }
  | { kind: 'problems'; name: string; problems: Problem[] }
  | { kind: 'find'; id: string }
  | { kind: 'share'; widget?: string };

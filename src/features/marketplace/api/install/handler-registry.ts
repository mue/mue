import { photoPackHandler } from '@/features/background/api/packs/install-photo-pack';
import { widgetPackHandler } from '@/features/custom/api/handler';
import type { PackHandler } from '@/features/marketplace/api/install/types';
import { quotePackHandler } from '@/features/quote/api/quote-pack-handler';
import { setupHandler } from '@/features/setups/api/setup-handler';

const handlers: Record<string, PackHandler | undefined> = {
  photos: photoPackHandler,
  quotes: quotePackHandler,
  settings: setupHandler,
  widget: widgetPackHandler,
};

export const getHandler = (type: string) => handlers[type];

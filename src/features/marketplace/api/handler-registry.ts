import { photoPackHandler } from '@/features/background/api/photo-pack-handler';
import type { PackHandler } from '@/features/marketplace/api/types';
import { quotePackHandler } from '@/features/quote/api/quote-pack-handler';
import { setupHandler } from '@/features/setups/api/setup-handler';

const handlers: Record<string, PackHandler | undefined> = {
  photos: photoPackHandler,
  quotes: quotePackHandler,
  settings: setupHandler,
};

export const getHandler = (type: string) => handlers[type];

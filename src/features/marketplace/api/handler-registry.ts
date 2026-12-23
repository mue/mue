import { photoPackHandler } from '@/features/background/api/photo-pack-handler';
import { quotePackHandler } from '@/features/quote/api/quote-pack-handler';
import { settingsHandler } from '@/features/marketplace/api/handlers/settings-handler';
import type { PackHandler } from '@/features/marketplace/api/types';

const handlers: Record<string, PackHandler | undefined> = {
  photos: photoPackHandler,
  quotes: quotePackHandler,
  settings: settingsHandler,
};

export const getHandler = (type: string) => handlers[type];

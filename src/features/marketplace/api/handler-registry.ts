import { photoPackHandler } from '@/features/background/marketplace/photo-pack-handler';
import { quotePackHandler } from '@/features/quote/marketplace/quote-pack-handler';
import { settingsHandler } from '@/features/marketplace/api/handlers/settings-handler';
import type { PackHandler } from '@/features/marketplace/api/types';

const handlers = new Map<string, PackHandler>([
  ['photos', photoPackHandler],
  ['quotes', quotePackHandler],
  ['settings', settingsHandler],
]);

export function registerHandler(type: string, handler: PackHandler) {
  if (typeof handler.install !== 'function') {
    throw new Error(`Handler for type "${type}" must have an install function`);
  }
  if (typeof handler.uninstall !== 'function') {
    throw new Error(`Handler for type "${type}" must have an uninstall function`);
  }
  handlers.set(type, handler);
}

export function getHandler(type: string) {
  return handlers.get(type) ?? null;
}

export function hasHandler(type: string) {
  return handlers.has(type);
}

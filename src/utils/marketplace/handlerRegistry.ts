import { photoPackHandler } from 'features/background/marketplace/photoPackHandler';
import { quotePackHandler } from 'features/quote/marketplace/quotePackHandler';
import { settingsHandler } from './handlers/settingsHandler';
import type { PackHandler } from './types';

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

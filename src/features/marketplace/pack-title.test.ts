import { expect, it } from 'vitest';

import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';

const item = (changes: Partial<MarketplaceItem>) => {
  return { type: 'widget', name: 'daily_focus', display_name: 'From the file', ...changes };
};

it('uses the translated name of our own widgets', () => {
  expect(packTitle(item({}) as MarketplaceItem)).toBe('Daily focus');
});

it.each([
  ['widgets nobody has translated', { name: 'something_new' }],
  ['widgets named like part of every object', { name: 'constructor' }],
  ['widgets from a file', { sideload: true }],
  ['other packs with the same name', { type: 'photos' }],
])('keeps the name of %s', (_, changes) => {
  expect(packTitle(item(changes) as MarketplaceItem)).toBe('From the file');
});

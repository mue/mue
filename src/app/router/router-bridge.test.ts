import { describe, expect, it } from 'vitest';
import { parseLocation } from '@/app/router/router-bridge';

describe('parseLocation', () => {
  it('returns null on the home page', () => {
    expect(parseLocation('/')).toBeNull();
  });

  it('reads settings sections and subsections', () => {
    expect(parseLocation('/settings/appearance/fonts')).toEqual({
      tab: 'settings',
      section: 'appearance',
      subSection: 'fonts',
      itemId: null,
    });
  });

  it('reads a discover category', () => {
    expect(parseLocation('/discover/quote_packs')).toEqual({
      tab: 'discover',
      section: 'quote_packs',
      subSection: null,
      itemId: null,
      category: 'quote_packs',
    });
  });

  it('reads a discover item without a category', () => {
    expect(parseLocation('/discover/item/abc')).toMatchObject({ category: 'all', itemId: 'abc' });
  });

  it('reads a collection and an item inside it', () => {
    expect(parseLocation('/discover/collection/red')).toMatchObject({
      category: 'collections',
      collection: 'red',
      fromCollection: false,
      itemId: null,
    });
    expect(parseLocation('/discover/collection/red/abc')).toMatchObject({
      collection: 'red',
      fromCollection: true,
      itemId: 'abc',
    });
  });
});

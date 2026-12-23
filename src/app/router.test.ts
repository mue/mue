import { describe, expect, it } from 'vitest';

import { discoverPath, parseLocation } from '@/app/router';

describe('parseLocation', () => {
  it('returns null on the home page', () => {
    expect(parseLocation('/')).toBeNull();
  });

  it('returns null for unknown pages', () => {
    expect(parseLocation('/nope')).toBeNull();
  });

  it('treats old marketplace links as discover', () => {
    expect(parseLocation('/marketplace')).toEqual(parseLocation('/discover'));

    expect(parseLocation('/marketplace/quote_packs')).toEqual(
      parseLocation('/discover/quote_packs'),
    );
  });

  it('reads settings sections and subsections', () => {
    expect(parseLocation('/settings/appearance/fonts')).toEqual({
      tab: 'settings',
      section: 'appearance',
      subSection: 'fonts',
      itemId: null,
    });
  });

  it('reads a page inside a widget', () => {
    expect(parseLocation('/settings/widgets/time-abc/appearance')).toMatchObject({
      section: 'widgets',
      subSection: 'time-abc/appearance',
    });
  });

  it('sends old widget pages to the widgets section', () => {
    expect(parseLocation('/settings/greeting/events')).toEqual(
      parseLocation('/settings/widgets/greeting/events'),
    );

    expect(parseLocation('/settings/order')).toEqual(parseLocation('/settings/widgets'));
  });

  it('keeps the modal closed in the layout editor', () => {
    expect(parseLocation('/edit/time')).toBeNull();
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

describe('discoverPath', () => {
  it('turns marketplace links into discover links', () => {
    expect(discoverPath('/marketplace')).toBe('/discover/all');
    expect(discoverPath('/marketplace?type=quote_packs')).toBe('/discover/quote_packs');
    expect(discoverPath('/marketplace?type=quotes')).toBe('/discover/quote_packs');
    expect(discoverPath('/marketplace/packs/abc')).toBe('/discover/item/abc');
    expect(discoverPath('/marketplace/packs/abc', 'quote_packs')).toBe('/discover/quote_packs/abc');

    expect(discoverPath('/marketplace/packs/abc', 'all', 'red')).toBe(
      '/discover/collection/red/abc',
    );

    expect(discoverPath('/marketplace/authors')).toBe('/discover/authors');
    expect(discoverPath('/marketplace/author/ada')).toBe('/discover/author/ada');
    expect(discoverPath('/blog')).toBeNull();
  });

  it('reads short category names and items inside a category', () => {
    expect(parseLocation('/discover/quotes')).toEqual(parseLocation('/discover/quote_packs'));

    expect(parseLocation('/discover/quote_packs/abc')).toMatchObject({
      category: 'quote_packs',
      itemId: 'abc',
    });
  });

  it('round-trips author pages', () => {
    expect(parseLocation('/discover/author/ada')).toMatchObject({ page: 'author/ada' });
  });
});

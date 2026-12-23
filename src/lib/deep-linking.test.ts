import { describe, expect, it } from 'vitest';

import { parseDeepLink } from '@/lib/deep-linking';

describe('parseDeepLink', () => {
  it('ignores empty and unknown hashes', () => {
    expect(parseDeepLink('')).toBeNull();
    expect(parseDeepLink('#')).toBeNull();
    expect(parseDeepLink('#nope')).toBeNull();
  });

  it('parses settings links', () => {
    expect(parseDeepLink('#settings/background/source')).toEqual({
      tab: 'settings',
      section: 'background',
      subSection: 'source',
      itemId: null,
    });

    expect(parseDeepLink('#settings/appearance')).toMatchObject({
      section: 'appearance',
      subSection: null,
    });
  });

  it('parses discover links, aliasing marketplace', () => {
    expect(parseDeepLink('#marketplace/74ef53ceed0b')).toMatchObject({
      tab: 'discover',
      itemId: '74ef53ceed0b',
      section: null,
    });

    expect(parseDeepLink('#discover/quote_packs/abc')).toMatchObject({
      category: 'quote_packs',
      itemId: 'abc',
      subSection: null,
    });

    expect(parseDeepLink('#discover/collection/featured')).toMatchObject({
      collection: 'featured',
      itemId: null,
    });

    expect(parseDeepLink('#discover/collection/featured/abc')).toMatchObject({
      collection: 'featured',
      itemId: 'abc',
      fromCollection: true,
    });
  });
});

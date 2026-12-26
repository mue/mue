import { describe, expect, it } from 'vitest';

import { isValidUrl } from '@/utils/links/is-valid-url';

describe('isValidUrl', () => {
  it('accepts http and https urls only', () => {
    expect(isValidUrl('https://muetab.com/path?x=1')).toBe(true);
    expect(isValidUrl('http://example.org')).toBe(true);
    expect(isValidUrl('example.org')).toBe(false);
    expect(isValidUrl('ftp://example.org')).toBe(false);
    expect(isValidUrl('see https://example.org')).toBe(false);
    expect(isValidUrl('javascript:alert("https://example.org")')).toBe(false);
  });
});

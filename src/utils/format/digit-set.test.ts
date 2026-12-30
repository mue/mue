import { describe, expect, it } from 'vitest';

import { digitSet } from '@/utils/format/digit-set';
import { formatDigits, numberLocale } from '@/utils/format/format-number';

describe('digitSet', () => {
  it('gives the ten digits a digit belongs to', () => {
    expect(digitSet('4')?.join('')).toBe('0123456789');
  });

  it.each(['ar', 'fa', 'bn', 'hi', 'ta'])('knows the digits of %s', (language) => {
    const digits = Array.from({ length: 10 }, (_, value) => {
      return formatDigits(value, numberLocale(language));
    });

    expect(digitSet(digits[7]!)).toEqual(digits);
  });

  it('gives nothing for other characters', () => {
    expect(digitSet(':')).toBeNull();
  });
});

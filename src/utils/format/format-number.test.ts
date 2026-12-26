import { expect, it } from 'vitest';

import {
  formatDigits,
  formatNumber,
  formatPercentage,
  numberLocale,
} from '@/utils/format/format-number';

it('writes numbers with the digits of the language', () => {
  expect(formatNumber(1234, numberLocale('en-GB'))).toBe('1,234');
  expect(formatNumber(12, numberLocale('fa'))).toBe('۱۲');
  expect(formatNumber(12, numberLocale('ar'))).toBe('١٢');
  expect(formatDigits('08', numberLocale('hi'))).toBe('८');
  expect(formatPercentage(0.256, 'en-GB')).toBe('26%');
});

it('never groups digits that are not an amount', () => {
  expect(formatDigits(2026, 'en-GB')).toBe('2026');
});

it('still shows something when the language or number makes no sense', () => {
  expect(formatNumber(12, null)).toBe('12');
  expect(formatNumber(12, 'not a language')).toBe('12');
  expect(formatPercentage(0.5, 'not a language')).toBe('50%');
  expect(formatDigits('--', 'en-GB')).toBe('--');
});

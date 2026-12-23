import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTimeUntilUpdate, shouldUpdateByFrequency } from '@/lib/frequency-manager';

const NOW = 1_700_000_000_000;

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => vi.useRealTimers());

describe('shouldUpdateByFrequency', () => {
  it('always updates on every refresh', () => {
    expect(shouldUpdateByFrequency('quote')).toBe(true);
    expect(localStorage.getItem('quoteStartTime')).toBeNull();
  });

  it('starts the clock on the first check', () => {
    localStorage.setItem('backgroundFrequency', 'hour');
    expect(shouldUpdateByFrequency('background')).toBe(true);
    expect(localStorage.getItem('backgroundStartTime')).toBe(String(NOW));
  });

  it('waits for the interval to pass', () => {
    localStorage.setItem('quoteFrequency', 'minute');
    localStorage.setItem('quoteStartTime', String(NOW - 30_000));
    expect(shouldUpdateByFrequency('quote')).toBe(false);
    expect(getTimeUntilUpdate('quote')).toBe(30_000);
    localStorage.setItem('quoteStartTime', String(NOW - 60_000));
    expect(shouldUpdateByFrequency('quote')).toBe(true);
    expect(getTimeUntilUpdate('quote')).toBe(0);
  });

  it('restarts the clock when the stored time is in the future or over a week old', () => {
    localStorage.setItem('quoteFrequency', 'day');
    for (const start of [NOW + 1000, NOW - 8 * 24 * 60 * 60 * 1000]) {
      localStorage.setItem('quoteStartTime', String(start));
      expect(shouldUpdateByFrequency('quote')).toBe(true);
      expect(localStorage.getItem('quoteStartTime')).toBe(String(NOW));
    }
  });
});

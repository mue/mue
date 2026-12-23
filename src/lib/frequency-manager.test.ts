import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTimeUntilUpdate, shouldUpdateByFrequency } from '@/lib/frequency-manager';
import { clearSettings, getRawSetting, setRawSetting } from '@/lib/settings';

const NOW = 1_700_000_000_000;

beforeEach(() => {
  clearSettings();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => vi.useRealTimers());

describe('shouldUpdateByFrequency', () => {
  it('always updates on every refresh', () => {
    expect(shouldUpdateByFrequency('quote')).toBe(true);
    expect(getRawSetting('quoteStartTime')).toBeNull();
  });

  it('starts the clock on the first check', () => {
    setRawSetting('backgroundFrequency', 'hour');
    expect(shouldUpdateByFrequency('background')).toBe(true);
    expect(getRawSetting('backgroundStartTime')).toBe(String(NOW));
  });

  it('waits for the interval to pass', () => {
    setRawSetting('quoteFrequency', 'minute');
    setRawSetting('quoteStartTime', String(NOW - 30_000));
    expect(shouldUpdateByFrequency('quote')).toBe(false);
    expect(getTimeUntilUpdate('quote')).toBe(30_000);
    setRawSetting('quoteStartTime', String(NOW - 60_000));
    expect(shouldUpdateByFrequency('quote')).toBe(true);
    expect(getTimeUntilUpdate('quote')).toBe(0);
  });

  it('restarts the clock when the stored time is in the future or over a week old', () => {
    setRawSetting('quoteFrequency', 'day');
    for (const start of [NOW + 1000, NOW - 8 * 24 * 60 * 60 * 1000]) {
      setRawSetting('quoteStartTime', String(start));
      expect(shouldUpdateByFrequency('quote')).toBe(true);
      expect(getRawSetting('quoteStartTime')).toBe(String(NOW));
    }
  });
});

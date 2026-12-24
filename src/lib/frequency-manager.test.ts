import { describe, expect, it } from 'vitest';

import { isDue, timeUntilDue } from '@/lib/frequency-manager';

const NOW = 1_700_000_000_000;

describe('isDue', () => {
  it('is always due on every refresh', () => {
    expect(isDue('refresh', NOW, NOW)).toBe(true);
    expect(timeUntilDue('refresh', NOW, NOW)).toBe(0);
  });

  it('is due when nothing has been shown yet', () => {
    expect(isDue('hour', 0, NOW)).toBe(true);
  });

  it('waits for the interval to pass', () => {
    expect(isDue('minute', NOW - 30_000, NOW)).toBe(false);
    expect(timeUntilDue('minute', NOW - 30_000, NOW)).toBe(30_000);
    expect(isDue('minute', NOW - 60_000, NOW)).toBe(true);
    expect(timeUntilDue('minute', NOW - 60_000, NOW)).toBe(0);
  });

  it('is due when the start time is in the future or over a week old', () => {
    expect(isDue('day', NOW + 1000, NOW)).toBe(true);
    expect(isDue('day', NOW - 8 * 24 * 60 * 60 * 1000, NOW)).toBe(true);
  });
});

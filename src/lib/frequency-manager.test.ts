import { describe, expect, it } from 'vitest';

import { isDue, timeUntilDue } from '@/lib/frequency-manager';

const NOW = 1_700_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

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

  it('is due when the start time is in the future', () => {
    expect(isDue('day', NOW + 1000, NOW)).toBe(true);
  });

  it('waits a whole week, and is still due long after', () => {
    expect(isDue('week', NOW - 6.9 * DAY, NOW)).toBe(false);
    expect(isDue('week', NOW - 7 * DAY, NOW)).toBe(true);
    expect(isDue('week', NOW - 30 * DAY, NOW)).toBe(true);
  });
});

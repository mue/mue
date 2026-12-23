import { describe, expect, it } from 'vitest';

import { countPerPeriod, periodEdges } from '@/features/stats/api/activity';

const now = new Date(2026, 0, 3, 15, 30);

describe('activity periods', () => {
  it('splits each range into whole hours, days or months, ending with the current one', () => {
    const today = periodEdges('today', now);
    const week = periodEdges('week', now);
    const month = periodEdges('month', now);
    const year = periodEdges('year', now);

    expect([today, week, month, year].map((edges) => edges.length - 1)).toEqual([24, 7, 30, 12]);
    expect(today[0]).toBe(new Date(2026, 0, 3).getTime());
    expect(week[0]).toBe(new Date(2025, 11, 28).getTime());
    expect(month[0]).toBe(new Date(2025, 11, 5).getTime());
    expect(year[0]).toBe(new Date(2025, 1, 1).getTime());

    for (const edges of [today, week, month]) {
      expect(edges.at(-1)).toBe(new Date(2026, 0, 4).getTime());
    }

    expect(year.at(-1)).toBe(new Date(2026, 1, 1).getTime());
  });

  it('counts events in the period they happened in', () => {
    const timestamps = [
      new Date(2025, 11, 27, 23, 59),
      new Date(2025, 11, 28),
      new Date(2026, 0, 2, 23, 59),
      new Date(2026, 0, 3),
      now,
    ].map((date) => date.getTime());

    expect(countPerPeriod(timestamps, periodEdges('week', now))).toEqual([1, 0, 0, 0, 0, 1, 2]);
  });
});

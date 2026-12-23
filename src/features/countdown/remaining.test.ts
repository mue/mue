import { describe, expect, it } from 'vitest';

import { formatDate, parseDate, remaining } from '@/features/countdown/remaining';

const now = new Date(2026, 11, 23, 20, 15);
const once = { time: '', yearly: false };

describe('countdown', () => {
  it('counts down to a date', () => {
    expect(remaining(now, { ...once, date: '2027-01-01' })).toMatchObject({
      phase: 'before',
      calendarDays: 9,
      days: 8,
      hours: 3,
      minutes: 45,
    });
  });

  it('counts down to New Year until a date is chosen', () => {
    expect(formatDate(remaining(now, { ...once, date: '' }).target)).toBe('2027-01-01');
    expect(remaining(new Date(2027, 0, 1, 9), { ...once, date: '' }).phase).toBe('today');
  });

  it('is today for the whole day, then counts up', () => {
    expect(remaining(now, { ...once, date: '2026-12-23' }).phase).toBe('today');
    expect(remaining(now, { ...once, date: '2026-12-20' })).toMatchObject({
      phase: 'after',
      calendarDays: 3,
    });
  });

  it('waits for the time on the day', () => {
    expect(remaining(now, { ...once, date: '2026-12-23', time: '21:30' })).toMatchObject({
      phase: 'before',
      calendarDays: 0,
      hours: 1,
      minutes: 15,
    });

    expect(remaining(now, { ...once, date: '2026-12-23', time: '20:15' }).phase).toBe('today');
  });

  it('moves to next year the day after when it repeats', () => {
    const birthday = { date: '1990-12-22', time: '', yearly: true };

    expect(formatDate(remaining(now, birthday).target)).toBe('2027-12-22');
    expect(remaining(new Date(2026, 11, 22, 23), birthday).phase).toBe('today');
  });

  it('keeps 29 February in February', () => {
    const leap = { date: '2024-02-29', time: '', yearly: true };

    expect(formatDate(remaining(now, leap).target)).toBe('2027-02-28');
    expect(formatDate(remaining(new Date(2028, 0, 5), leap).target)).toBe('2028-02-29');
  });

  it('counts whole days across a clock change', () => {
    expect(remaining(new Date(2026, 6, 1), { ...once, date: '2026-12-25' })).toMatchObject({
      days: 177,
      hours: 0,
    });

    expect(remaining(new Date(2026, 2, 1), { ...once, date: '2026-04-01' })).toMatchObject({
      days: 31,
      hours: 0,
    });
  });

  it('ignores a date it cannot read', () => {
    expect(parseDate('nonsense')).toBeNull();
  });
});

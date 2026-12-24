import { describe, expect, it } from 'vitest';

import {
  clockParts,
  clockText,
  dateText,
  isoWeek,
  weekNumber,
  weekText,
  patternText,
  type DateSettings,
} from '@/features/time/format';

const at = (iso: string) => new Date(iso);
const clock = (iso: string, timeformat: string, zero = true, seconds = false) => {
  return clockText(clockParts(at(iso), { timeformat, zero, seconds }));
};

describe('clock', () => {
  it('formats 24 hour time', () => {
    expect(clock('2026-03-10T07:05:09', 'twentyfourhour')).toBe('07:05');
    expect(clock('2026-03-10T07:05:09', 'twentyfourhour', false)).toBe('7:05');
    expect(clock('2026-03-10T07:05:09', 'twentyfourhour', true, true)).toBe('07:05:09');
  });

  it('formats 12 hour time with AM and PM', () => {
    expect(clock('2026-03-10T00:30', 'twelvehour', false)).toBe('12:30');
    expect(clock('2026-03-10T12:30', 'twelvehour', false)).toBe('12:30');
    expect(clock('2026-03-10T13:30', 'twelvehour')).toBe('01:30');

    expect(
      clockParts(at('2026-03-10T11:59'), { timeformat: 'twelvehour', zero: true, seconds: false })
        .ampm,
    ).toBe('AM');

    expect(
      clockParts(at('2026-03-10T12:00'), { timeformat: 'twelvehour', zero: true, seconds: false })
        .ampm,
    ).toBe('PM');
  });
});

const short: DateSettings = {
  dateType: 'short',
  datezero: true,
  dateFormat: 'DMY',
  shortFormat: 'dots',
  datenth: false,
  dayofweek: false,
};

describe('date', () => {
  const day = at('2026-03-07T10:00');

  it('formats short dates in every order and separator', () => {
    expect(dateText(day, short, 'en-GB')).toBe('07.03.2026');
    expect(dateText(day, { ...short, datezero: false }, 'en-GB')).toBe('7.3.2026');

    expect(dateText(day, { ...short, dateFormat: 'MDY', shortFormat: 'slashes' }, 'en-GB')).toBe(
      '03/07/2026',
    );

    expect(dateText(day, { ...short, dateFormat: 'YMD', shortFormat: 'gaps' }, 'en-GB')).toBe(
      '2026 - 03 - 07',
    );

    expect(dateText(day, { ...short, shortFormat: 'dash' }, 'en-GB')).toBe('07-03-2026');
  });

  it('formats long dates', () => {
    const long = { ...short, dateType: 'long' };

    expect(dateText(day, long, 'en-GB')).toBe('7 March 2026');

    expect(dateText(day, { ...long, datenth: true, dayofweek: true }, 'en-GB')).toBe(
      '7th March 2026, Saturday',
    );

    expect(dateText(day, { ...long, dateFormat: 'MDY' }, 'en-GB')).toBe('March 7, 2026');
    expect(dateText(day, { ...long, dateFormat: 'YMD' }, 'en-GB')).toBe('2026 March 7');
  });

  it('numbers ISO weeks', () => {
    expect(isoWeek(at('2026-01-01T12:00'))).toBe(1);
    expect(isoWeek(at('2027-01-01T12:00'))).toBe(53);
    expect(isoWeek(at('2026-12-19T12:00'))).toBe(51);
    expect(weekText('Week', 51)).toBe('Week 51');
    expect(weekText('Woche {number}', 51)).toBe('Woche 51');
  });

  it('numbers weeks from Sunday or Saturday, starting with the one with 1 January', () => {
    expect(weekNumber(at('2027-01-01T12:00'), 'monday')).toBe(53);
    expect(weekNumber(at('2027-01-01T12:00'), 'sunday')).toBe(1);
    expect(weekNumber(at('2026-12-26T23:30'), 'sunday')).toBe(52);
    expect(weekNumber(at('2026-12-27T00:30'), 'sunday')).toBe(1);
    expect(weekNumber(at('2026-01-02T12:00'), 'saturday')).toBe(1);
    expect(weekNumber(at('2026-01-03T12:00'), 'saturday')).toBe(2);
  });
});

describe('custom dates', () => {
  const day = new Date(2026, 2, 7, 10);

  it('fills in every part and keeps the rest', () => {
    expect(patternText(day, '{weekday_short}, {day_padded}/{month_number} {year}!', 'en-GB')).toBe(
      'Sat, 07/03 2026!',
    );
  });

  it('leaves unknown parts as they are', () => {
    expect(patternText(day, '{day} {constructor} {', 'en-GB')).toBe('7 {constructor} {');
  });
});

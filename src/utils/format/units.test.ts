import { expect, it } from 'vitest';

import { dayName, timeAgo, unitLabel, unitText } from '@/utils/format/units';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

it('names units in the language, one or many', () => {
  expect(unitText(1, 'day', 'en-GB')).toBe('1 day');
  expect(unitText(2, 'day', 'de-DE')).toBe('2 Tage');
  expect(unitLabel(1, 'hour', 'en-GB')).toBe('hour');
  expect(unitLabel(3, 'hour', 'en-GB')).toBe('hours');
});

it('names the days around today', () => {
  expect(dayName(0, 'en-GB')).toBe('Today');
  expect(dayName(1, 'en-GB')).toBe('Tomorrow');
  expect(dayName(-1, 'fr')).toBe('Hier');
});

it.each([
  [0, 'this minute'],
  [59 * MINUTE, '59 min ago'],
  [HOUR, '1 hr ago'],
  [23 * HOUR, '23 hr ago'],
  [DAY, 'yesterday'],
  [3 * DAY, '3 days ago'],
])('says how long ago %i ms was', (elapsed, text) => {
  expect(timeAgo(0, elapsed, 'en-GB')).toBe(text);
});

it('never puts something in the future when clocks differ', () => {
  expect(timeAgo(HOUR, 0, 'en-GB')).toBe('this minute');
});

import { expect, it } from 'vitest';

import { dayPartOf } from '@/features/background/api/match/day-part';

it.each([
  [0, 'night'],
  [4, 'night'],
  [5, 'morning'],
  [12, 'afternoon'],
  [18, 'evening'],
  [21, 'evening'],
  [22, 'night'],
])('%i:00 is %s', (hour, part) => {
  expect(dayPartOf(new Date(2026, 5, 1, hour))).toBe(part);
});

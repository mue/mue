import { expect, it } from 'vitest';

import { cityName, cityTime, differenceText } from '@/features/time/cities';

const evening = new Date('2026-12-23T20:15:00Z');
const summer = new Date('2026-07-01T12:00:00Z');

it('knows when it is tomorrow somewhere else', () => {
  expect(cityTime(evening, 'Asia/Tokyo', 'Europe/London')).toMatchObject({
    dayOffset: 1,
    difference: 540,
  });

  expect(cityTime(evening, 'America/New_York', 'Europe/London')).toMatchObject({
    dayOffset: 0,
    difference: -300,
  });

  expect(cityTime(evening, 'America/New_York', 'Asia/Tokyo').dayOffset).toBe(-1);
});

it('follows clock changes and half hours', () => {
  expect(cityTime(evening, 'Asia/Kolkata', 'Europe/London').difference).toBe(330);
  expect(cityTime(summer, 'Asia/Kolkata', 'Europe/London').difference).toBe(270);
  expect(differenceText(-330, 'en-GB')).toBe('5h 30m');
});

it('is right while the clocks change', () => {
  const change = new Date('2026-03-29T05:15:00Z');
  const { time, difference } = cityTime(change, 'America/New_York', 'Europe/London');

  expect(time.getHours()).toBe(1);
  expect(difference).toBe(-300);
});

it('names cities from their time zone unless they have been renamed', () => {
  expect(cityName({ zone: 'America/Argentina/Buenos_Aires', name: '' })).toBe('Buenos Aires');
  expect(cityName({ zone: 'Australia/Sydney', name: 'Mum' })).toBe('Mum');
});

import { expect, it } from 'vitest';

import { nextLink } from '@/features/quicklinks/api/links/next-link';

const boxes = [0, 1, 2, 3, 4, 5, 6].map((index) => ({
  x: (index % 4) * 50,
  y: Math.floor(index / 4) * 60,
  width: 40,
}));

it('moves along rows and stops at the ends', () => {
  expect(nextLink(boxes, 0, 'ArrowRight')).toBe(1);
  expect(nextLink(boxes, 0, 'ArrowLeft')).toBe(0);
  expect(nextLink(boxes, 0, 'ArrowLeft', true)).toBe(1);
  expect(nextLink(boxes, 6, 'ArrowRight')).toBe(6);
  expect(nextLink(boxes, 4, 'Home')).toBe(0);
  expect(nextLink(boxes, 0, 'End')).toBe(6);
});

it('moves to the nearest link in the row above or below', () => {
  expect(nextLink(boxes, 1, 'ArrowDown')).toBe(5);
  expect(nextLink(boxes, 3, 'ArrowDown')).toBe(6);
  expect(nextLink(boxes, 5, 'ArrowUp')).toBe(1);
  expect(nextLink(boxes, 1, 'ArrowUp')).toBe(1);
  expect(nextLink(boxes, 1, 'a')).toBeNull();
});

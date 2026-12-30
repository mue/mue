import { afterEach, expect, it, vi } from 'vitest';

import { portraitUrl } from '@/features/quote/api/portrait-url';

const thumb = (width: number) => {
  return `https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Ada.jpg/${width}px-Ada.jpg?utm_source=mue`;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('asks for the smallest step that fills the picture on this screen', () => {
  vi.stubGlobal('devicePixelRatio', 1);
  expect(portraitUrl(thumb(330), 44)).toBe(thumb(120));

  vi.stubGlobal('devicePixelRatio', 2);
  expect(portraitUrl(thumb(330), 88)).toBe(thumb(250));
});

it('never asks for more than the address already has', () => {
  vi.stubGlobal('devicePixelRatio', 3);

  expect(portraitUrl(thumb(330), 176)).toBe(thumb(330));
  expect(portraitUrl(thumb(120), 88)).toBe(thumb(120));
});

it('leaves other addresses alone', () => {
  const original = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Ada.jpg';
  const elsewhere = 'https://img.test/thumb/a/330px-Ada.jpg';

  expect(portraitUrl(original, 44)).toBe(original);
  expect(portraitUrl(elsewhere, 44)).toBe(elsewhere);
});

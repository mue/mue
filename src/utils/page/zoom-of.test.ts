import { afterEach, expect, it } from 'vitest';

import { zoomOf } from '@/utils/page/zoom-of';

afterEach(() => {
  document.body.replaceChildren();
});

it('reads the zoom when the browser reports it', () => {
  const element = document.createElement('div');

  Object.defineProperty(element, 'currentCSSZoom', { value: 0.5 });

  expect(zoomOf(element)).toBe(0.5);
});

it('multiplies the zoom of every parent in Safari', () => {
  document.body.innerHTML =
    '<div style="zoom: 0.5"><div style="zoom: 0.8"><span></span></div></div>';

  expect(zoomOf(document.querySelector('span'))).toBeCloseTo(0.4);
});

it('treats a missing element as not zoomed', () => {
  expect(zoomOf(null)).toBe(1);
});

import { afterEach, expect, it, vi } from 'vitest';

import { crossFade } from '@/utils/cross-fade';

afterEach(() => {
  document.body.classList.remove('no-animations');
  Reflect.deleteProperty(document, 'startViewTransition');
});

it('blends a change, or just makes it where that is not possible or wanted', async () => {
  const change = vi.fn();
  const start = vi.fn((run: () => void) => {
    run();
    return { ready: Promise.resolve() };
  });

  vi.stubGlobal('matchMedia', () => ({ matches: false }));

  crossFade(change);
  expect(change).toHaveBeenCalledTimes(1);

  Object.assign(document, { startViewTransition: start });
  crossFade(change);
  expect(start).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledTimes(2);
  expect(document.documentElement.classList).toContain('blending');

  await Promise.resolve();
  expect(document.documentElement.classList).not.toContain('blending');

  document.body.classList.add('no-animations');
  crossFade(change);
  expect(start).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledTimes(3);
});

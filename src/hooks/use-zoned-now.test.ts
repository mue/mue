import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { useAlignedNow } from '@/hooks/use-zoned-now';

const START = new Date('2026-01-01T12:00:00Z');

let root: Root;
let container: HTMLElement;
let renders = 0;

function Clock({ whileHidden }: { whileHidden: boolean }) {
  const now = useAlignedNow(1000, { whileHidden });

  renders += 1;

  return now.toISOString();
}

const text = () => container.textContent;

function show(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
}

const wait = (time: number) => act(() => vi.advanceTimersByTimeAsync(time));

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers({ now: START });

  container = document.createElement('div');
  root = createRoot(container);
  renders = 0;
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('stops while the tab is hidden and is right again as soon as it is seen', async () => {
  act(() => root.render(createElement(Clock, { whileHidden: false })));

  await wait(1000);
  expect(text()).toBe('2026-01-01T12:00:01.000Z');

  show(true);

  const before = renders;

  await wait(60_000);
  expect(renders).toBe(before);

  show(false);
  expect(text()).toBe('2026-01-01T12:01:01.000Z');

  await wait(1000);
  expect(text()).toBe('2026-01-01T12:01:02.000Z');
});

it('keeps going in a hidden tab when asked, so a timer can still ring', async () => {
  act(() => root.render(createElement(Clock, { whileHidden: true })));
  show(true);

  await wait(5000);
  expect(text()).toBe('2026-01-01T12:00:05.000Z');
});

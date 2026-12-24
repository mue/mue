import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const KEY = 'mue:reloaded';

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000_000 });
  vi.resetModules();
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

async function listen() {
  const listeners = new Map<string, () => void>();

  const spy = vi.spyOn(window, 'addEventListener').mockImplementation((type, listener) => {
    listeners.set(type, listener as () => void);
  });

  const { reloadWhenOutdated } = await import('./outdated');

  reloadWhenOutdated();
  spy.mockRestore();

  return (type: string) => listeners.get(type)?.();
}

test('reloads when a file has gone', async () => {
  const fire = await listen();

  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).not.toBeNull();
});

test('leaves a page alone that is already reloading', async () => {
  const fire = await listen();

  fire('beforeunload');
  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).toBeNull();
});

test('still reloads later if leaving the page was called off', async () => {
  const fire = await listen();

  fire('beforeunload');
  vi.advanceTimersByTime(6_000);
  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).not.toBeNull();
});

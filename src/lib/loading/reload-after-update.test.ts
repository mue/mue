import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const KEY = 'mue:reloaded';

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000_000 });
  vi.resetModules();
  sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function listen() {
  const listeners = new Map<string, (event: object) => void>();

  const spy = vi.spyOn(window, 'addEventListener').mockImplementation((type, listener) => {
    listeners.set(type, listener as (event: object) => void);
  });

  vi.stubGlobal('navigation', {
    addEventListener: (type: string, listener: (event: object) => void) => {
      listeners.set(type, listener);
    },
  });

  const { reloadWhenOutdated } = await import('./reload-after-update');

  reloadWhenOutdated();
  spy.mockRestore();

  return (type: string, event = {}) => listeners.get(type)?.(event);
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

test('leaves a page alone that is on its way to another site', async () => {
  const fire = await listen();

  fire('navigate', { destination: { sameDocument: false }, downloadRequest: null });
  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).toBeNull();
});

test.each([
  ['opening another part of Mue', { destination: { sameDocument: true }, downloadRequest: null }],
  ['saving a file', { destination: { sameDocument: false }, downloadRequest: 'backup.json' }],
])('still reloads after %s', async (_, event) => {
  const fire = await listen();

  fire('navigate', event);
  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).not.toBeNull();
});

test('still reloads later if leaving the page was called off', async () => {
  const fire = await listen();

  fire('beforeunload');
  vi.advanceTimersByTime(6_000);
  fire('vite:preloadError');

  expect(sessionStorage.getItem(KEY)).not.toBeNull();
});

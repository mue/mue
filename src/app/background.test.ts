import { encodeSetup } from '@mue/widget-kit/link';
import { beforeEach, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import background from '@/entrypoints/background';

type Listener = (...values: any[]) => void;

const listeners: Record<'installed' | 'external', Listener> = {
  installed: () => {},
  external: () => {},
};

const create = vi.fn(async () => ({}));
const setUninstallURL = vi.fn();

beforeEach(() => {
  create.mockClear();

  vi.spyOn(browser.runtime, 'getURL').mockImplementation((path) => `extension:/${path}`);
  vi.spyOn(browser.tabs, 'create').mockImplementation(create as never);

  Object.assign(browser.runtime, {
    setUninstallURL,
    onInstalled: { addListener: (listener: Listener) => (listeners.installed = listener) },
    onMessageExternal: { addListener: (listener: Listener) => (listeners.external = listener) },
  });

  background.main();
});

it('opens a new tab after installing, but not after an update', () => {
  listeners.installed({ reason: 'update' });
  listeners.installed({ reason: 'chrome_update' });
  expect(create).not.toHaveBeenCalled();

  listeners.installed({ reason: 'install' });
  expect(create).toHaveBeenCalledExactlyOnceWith({ url: 'extension://newtab.html' });
});

it('opens a setup for muetab.com and says no to everyone else', () => {
  const code = encodeSetup({ v: 1, widgets: [{ type: 'time', place: 'center' }] });
  const message = { type: 'mue:share', code };
  const reply = vi.fn();

  listeners.external(message, { origin: 'https://evil.test' }, reply);
  expect(reply).toHaveBeenLastCalledWith({ ok: false });
  expect(create).not.toHaveBeenCalled();

  listeners.external(message, { origin: 'https://muetab.com' }, reply);
  expect(reply).toHaveBeenLastCalledWith({ ok: true });
  expect(create).toHaveBeenCalledExactlyOnceWith({
    url: `extension://newtab.html#/setup/${code}`,
  });
});

it('says where people go after removing Mue', () => {
  expect(setUninstallURL).toHaveBeenCalledWith('https://muetab.com/uninstall');
});

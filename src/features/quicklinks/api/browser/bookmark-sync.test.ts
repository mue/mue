import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { startBookmarkSync, syncBookmarks } from '@/features/quicklinks/api/browser/bookmark-sync';
import type { QuickLink } from '@/features/quicklinks/api/types';

type Node = { id: string; title: string; url?: string; children?: Node[] };

const listeners = new Set<() => void>();
const event = {
  addListener: (listener: () => void) => listeners.add(listener),
  removeListener: (listener: () => void) => listeners.delete(listener),
};

let folders: Node[] = [];
let allowed = true;
let stop = () => {};

const mark = (id: string, title: string): Node => ({ id, title, url: `https://${id}.test` });
const setBar = (...children: Node[]) => (folders = [{ id: '1', title: 'Bar', children }]);

const names = (id: string | null = null) => {
  return getSetting('quicklinks.links', id).map(({ name }) => name);
};

const edit = (update: (links: QuickLink[]) => QuickLink[]) => {
  setSetting('quicklinks.links', update(getSetting('quicklinks.links')));
};

const start = async () => {
  stop = startBookmarkSync();
  await vi.advanceTimersByTimeAsync(1000);
};

const change = async () => {
  listeners.forEach((listener) => listener());
  await vi.advanceTimersByTimeAsync(1000);
};

beforeEach(() => {
  vi.useFakeTimers();
  resetStorage();
  allowed = true;
  setBar(mark('a', 'A'), mark('b', 'B'));

  Object.assign(browser, {
    permissions: { contains: async () => allowed, onAdded: event },
    bookmarks: {
      getTree: async () => [{ id: '0', title: '', children: folders }],
      onCreated: event,
      onChanged: event,
      onRemoved: event,
    },
  });

  setSetting('quicklinks.enabled', true);
  setSetting('quicklinks.syncBookmarks', true);
});

afterEach(() => {
  stop();
  listeners.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('syncs when a tab opens and when bookmarks change', async () => {
  await start();
  expect(names()).toEqual(['A', 'B']);

  setBar(mark('a', 'Renamed'), mark('c', 'C'));
  await change();
  expect(names()).toEqual(['Renamed', 'C']);
});

it('writes nothing when nothing changed', async () => {
  await start();
  const before = settingsStore.getState();

  await change();
  expect(settingsStore.getState()).toBe(before);
});

it('does nothing when it is off or not allowed, and starts when turned on', async () => {
  setSetting('quicklinks.syncBookmarks', false);
  await start();
  expect(names()).toEqual([]);

  allowed = false;
  setSetting('quicklinks.syncBookmarks', true);
  await vi.advanceTimersByTimeAsync(1000);
  expect(names()).toEqual([]);

  allowed = true;
  await change();
  expect(names()).toEqual(['A', 'B']);
});

it('leaves out links people removed until they sync by hand', async () => {
  await start();
  edit((links) => links.filter(({ name }) => name !== 'A'));

  await change();
  expect(names()).toEqual(['B']);

  expect(await syncBookmarks('quicklinks')).toEqual({ imported: 1, updated: 0, removed: 0 });
  expect(names()).toEqual(['B', 'A']);
});

it('keeps what people changed or added themselves', async () => {
  edit(() => [{ key: 'own', name: 'Mine', url: 'https://a.test' }]);
  await start();
  expect(names()).toEqual(['Mine', 'B']);

  edit((links) => links.map((link) => (link.name === 'B' ? { ...link, name: 'Edited' } : link)));
  setBar(mark('b', 'New title'));
  await change();
  expect(names()).toEqual(['Mine', 'Edited']);

  setBar();
  await change();
  expect(names()).toEqual(['Mine', 'Edited']);
});

it('does not mix up bookmarks with the same id on another device', async () => {
  const link = { key: 'x', name: 'Other', url: 'https://other.test', bookmarkId: 'a' };

  edit(() => [link]);
  await start();

  expect(getSetting('quicklinks.links')[0]).toEqual(link);
  expect(names()).toEqual(['Other', 'A', 'B']);
});

it('keeps every link when bookmarks cannot be read', async () => {
  await start();
  vi.spyOn(console, 'error').mockImplementation(() => {});

  folders = [];
  await change();
  expect(names()).toEqual(['A', 'B']);
});

it('only takes websites, from the bookmarks bar in Firefox too', async () => {
  folders = [
    { id: 'menu________', title: 'Menu', children: [mark('m', 'Menu')] },
    {
      id: 'toolbar_____',
      title: 'Toolbar',
      children: [mark('t', 'Toolbar'), { id: 's', title: 'Script', url: 'javascript:alert(1)' }],
    },
  ];

  await start();
  expect(names()).toEqual(['Toolbar']);
});

it('syncs copies on their own', async () => {
  setSetting('quicklinks.syncBookmarks', false);

  settingsStore.setState((state) => ({
    widgets: {
      ...state.widgets,
      items: [
        ...state.widgets.items,
        {
          id: 'quicklinks-2',
          type: 'quicklinks',
          position: null,
          width: null,
          height: null,
          settings: { ...state.quicklinks, syncBookmarks: true },
        },
      ],
    },
  }));

  await start();
  expect(names()).toEqual([]);
  expect(names('quicklinks-2')).toEqual(['A', 'B']);
});

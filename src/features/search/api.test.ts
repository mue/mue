import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { search } from '@/features/search/api';

beforeEach(() => {
  resetStorage();
  vi.stubEnv('BROWSER', 'firefox');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('uses the search engine of the browser, in the same tab', () => {
  const query = vi.fn(async () => {});

  Object.assign(browser, { search: { query } });
  search('cats & dogs');

  expect(query).toHaveBeenCalledExactlyOnceWith({
    text: 'cats & dogs',
    disposition: 'CURRENT_TAB',
  });
});

it('uses a new tab when asked to', () => {
  const query = vi.fn(async () => {});

  Object.assign(browser, { search: { query } });
  search('cats', true);

  expect(query).toHaveBeenCalledExactlyOnceWith({ text: 'cats', disposition: 'NEW_TAB' });
});

it('opens a new tab itself where the browser cannot search', () => {
  const tab = { opener: window };
  const open = vi.fn(() => tab);

  Object.assign(browser, { search: undefined });
  vi.stubGlobal('open', open);
  search('cats & dogs', true);

  expect(open).toHaveBeenCalledExactlyOnceWith(
    'https://www.google.com/search?q=cats%20%26%20dogs',
    '_blank',
  );
  expect(tab.opener).toBeNull();
});

it('uses the chosen engine, except in Chrome', () => {
  const query = vi.fn(async () => {});
  const open = vi.fn(() => ({ opener: window }));

  Object.assign(browser, { search: { query } });
  vi.stubGlobal('open', open);
  setSetting('search.engine', 'ecosia');
  search('cats', true);

  expect(open).toHaveBeenCalledExactlyOnceWith('https://www.ecosia.org/search?q=cats', '_blank');
  expect(query).not.toHaveBeenCalled();

  vi.stubEnv('BROWSER', 'chrome');
  search('cats', true);

  expect(open).toHaveBeenCalledOnce();
  expect(query).toHaveBeenCalledExactlyOnceWith({ text: 'cats', disposition: 'NEW_TAB' });
});

it('leaves it to the browser when the custom address cannot be used', () => {
  const query = vi.fn(async () => {});

  Object.assign(browser, { search: { query } });
  setSetting('search.engine', 'custom');
  setSetting('search.customUrl', 'javascript:alert("%s")');
  search('cats');

  expect(query).toHaveBeenCalledOnce();
});

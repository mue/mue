import { afterEach, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import { search } from '@/features/search/api';

afterEach(() => vi.unstubAllGlobals());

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

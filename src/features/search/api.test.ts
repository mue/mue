import { expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import { search } from '@/features/search/api';

it('uses the search engine of the browser, in the same tab', () => {
  const query = vi.fn(async () => {});

  Object.assign(browser, { search: { query } });
  search('cats & dogs');

  expect(query).toHaveBeenCalledExactlyOnceWith({
    text: 'cats & dogs',
    disposition: 'CURRENT_TAB',
  });
});

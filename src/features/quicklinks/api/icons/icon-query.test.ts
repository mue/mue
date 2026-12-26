import { beforeEach, expect, it } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { iconQuery } from '@/features/quicklinks/api/icons/icon-query';
import { iconState } from '@/features/quicklinks/state';

beforeEach(() => resetStorage());

it('remembers icons for a month and looks for missing ones again after a day', () => {
  const days = (count: number) => Date.now() - count * 24 * 60 * 60 * 1000;

  iconState.setState({
    found: {
      'https://a.com': { url: 'a.png', checked: days(20) },
      'https://b.com': { url: 'b.png', checked: days(40) },
      'https://c.com': { url: null, checked: days(0.5) },
      'https://d.com': { url: null, checked: days(2) },
      'https://e.com': { url: 'https://t1.gstatic.com/faviconV2?url=e', checked: days(1) },
    },
  });

  expect(iconQuery('https://a.com/page').initialData).toBe('a.png');
  expect(iconQuery('b.com').initialData).toBeUndefined();
  expect(iconQuery('c.com').initialData).toBeNull();
  expect(iconQuery('d.com').initialData).toBeUndefined();
  expect(iconQuery('e.com').initialData).toBeUndefined();
});

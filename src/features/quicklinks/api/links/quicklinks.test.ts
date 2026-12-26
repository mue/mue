import { beforeEach, expect, it } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/links/quicklinks-utils';

beforeEach(() => resetStorage());

it('reads and writes the links setting', () => {
  expect(readQuicklinks()).toEqual([]);
  writeQuicklinks([{ name: 'A', url: 'a.com' }]);
  expect(readQuicklinks()).toEqual([{ name: 'A', url: 'a.com' }]);
});

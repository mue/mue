import { expect, it } from 'vitest';

import { isFromOutside, readyLookId } from '@/features/marketplace/library';

it('tells what came from a file or link from what ships with Mue', () => {
  const pack = { name: 'One thought', type: 'settings' };

  expect(isFromOutside({ ...pack, sideload: true })).toBe(true);
  expect(isFromOutside({ ...pack, id: readyLookId('thought'), sideload: true })).toBe(false);
  expect(isFromOutside({ ...pack, id: 'abc' })).toBe(false);
});

import { expect, it } from 'vitest';

import { dockScale } from '@/features/quicklinks/components/dock';

it('grows the icon under the pointer most, its neighbours less and the rest not at all', () => {
  expect(dockScale(0)).toBeCloseTo(1.3);
  expect(dockScale(1)).toBeGreaterThan(1.1);
  expect(dockScale(1)).toBeLessThan(dockScale(0.5));
  expect(dockScale(2.4)).toBe(1);
  expect(dockScale(10)).toBe(1);
});

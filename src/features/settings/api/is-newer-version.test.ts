import { describe, expect, it } from 'vitest';

import { isNewerVersion } from '@/features/settings/api/is-newer-version';

describe('isNewerVersion', () => {
  it.each([
    ['v7.6.2', '7.6.1', true],
    ['7.10.0', '7.9.9', true],
    ['v8.0.0', '7.10.0', true],
    ['v7.10.0', '8.0.0', false],
    ['v7.6.1', '7.6.1', false],
    ['v7.6.0', '7.6.1', false],
    ['v7.7.0', '7.7.0-beta.2', true],
    ['v7.6.1', '7.7.0-beta.1', false],
  ])('compares %s with installed %s', (latest, current, expected) => {
    expect(isNewerVersion(latest, current)).toBe(expected);
  });
});

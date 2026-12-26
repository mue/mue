import { describe, expect, it } from 'vitest';

import { addUTMParams, getAttributionConfig } from '@/features/background/api/credit/attribution';

describe('getAttributionConfig', () => {
  it('is what the pack says', () => {
    const attribution_config = { source_name: 'Foo', photographer_link: false };

    expect(getAttributionConfig({ source: 'api:mue', attribution_config })).toBe(
      attribution_config,
    );
  });

  it('credits Mue for photos without a pack, and nobody else', () => {
    for (const source of ['mue', 'api:mue']) {
      expect(getAttributionConfig({ source }).source_name).toBe('Mue');
    }

    for (const source of ['static', 'api:other', undefined]) {
      expect(getAttributionConfig({ source })).toEqual({ source_link: false });
    }
  });
});

describe('addUTMParams', () => {
  it('appends UTM parameters only when enabled', () => {
    expect(addUTMParams('https://u.test/a?b=1', { utm_enabled: true })).toBe(
      'https://u.test/a?b=1&utm_source=mue&utm_medium=referral',
    );

    expect(addUTMParams('https://p.test/', {})).toBe('https://p.test/');
  });
});

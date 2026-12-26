import { describe, expect, it } from 'vitest';

import { addUTMParams, getAttributionConfig } from '@/features/background/api/credit/attribution';

describe('getAttributionConfig', () => {
  it('uses provider defaults from the source', () => {
    expect(getAttributionConfig({ source: 'api:unsplash' })).toMatchObject({
      source_name: 'Unsplash',
      utm_enabled: true,
    });

    expect(getAttributionConfig({ source: 'static' }).photographer_link).toBe(false);
  });

  it('fills in a pack config', () => {
    expect(
      getAttributionConfig({ source: 'api:foo', attribution_config: { source_link: false } }),
    ).toMatchObject({
      enabled: true,
      source_link: false,
      source_name: 'Foo',
      utm_source: 'mue',
      format: 'default',
    });
  });

  it('falls back to what the photo has', () => {
    expect(getAttributionConfig({ source: 'other', photoURL: 'x' })).toEqual({
      enabled: true,
      photographer_link: false,
      source_link: false,
      utm_enabled: false,
      photo_page_link: true,
      source_name: 'Other',
    });
  });
});

describe('addUTMParams', () => {
  it('appends UTM parameters only when enabled', () => {
    const config = getAttributionConfig({ source: 'unsplash' });

    expect(addUTMParams('https://u.test/a?b=1', config)).toBe(
      'https://u.test/a?b=1&utm_source=mue&utm_medium=referral',
    );

    expect(addUTMParams('https://p.test/', getAttributionConfig({ source: 'pexels' }))).toBe(
      'https://p.test/',
    );
  });
});

import { describe, expect, it } from 'vitest';

import { fromLegacy, isLegacyExport, legacySettings } from '@/lib/settings/legacy';

describe('legacySettings', () => {
  it('maps flat keys to typed paths', () => {
    const settings = legacySettings({
      zoomClock: '120',
      seconds: 'true',
      order: '["time","greeting"]',
      clockFont: 'Inter',
      textBorder: 'true',
      language: 'zh_Hant',
    });

    expect(settings.time).toEqual({ zoom: 120, seconds: true, font: { family: 'Inter' } });

    expect(settings.app).toMatchObject({
      widgetOrder: ['time', 'greeting'],
      textShadow: 'old',
      language: 'zh-Hant',
    });
  });

  it('keeps old single custom quotes', () => {
    const settings = legacySettings({ customQuote: 'Hello', customQuoteAuthor: 'Ada' });

    expect(settings.quote.custom).toEqual([{ quote: 'Hello', author: 'Ada' }]);
  });

  it('upgrades version 1 quick links', () => {
    const settings = legacySettings({ quicklinks: '[{"name":"A","url":"a.com","key":"1"}]' });

    expect(settings.quicklinks.links[0]).toMatchObject({ name: 'A', iconType: 'auto', order: 0 });
  });
});

describe('fromLegacy', () => {
  it('moves library, stats and favourites into their stores', () => {
    const values = fromLegacy({
      installed: '[{"name":"Pack","type":"quotes"}]',
      enabledPacks: '{"Pack":false}',
      photopack_settings_abc: '{"quality":"high"}',
      statsData: '{"tabs-opened":3}',
      favouriteQuote: '"Hi" - Ada',
      favourite: '{"type":"photo_pack","url":"src/assets/offline-images/3.webp"}',
    });

    expect(values['library:installed']).toEqual([{ name: 'Pack', type: 'quotes' }]);
    expect(values['library:enabled']).toEqual({ Pack: false });
    expect(values['library:packSettings']).toEqual({ abc: { quality: 'high' } });
    expect(values['stats:data']).toEqual({ 'tabs-opened': 3 });
    expect(values['state:quote:favourite']).toMatchObject({ quote: '"Hi"', author: 'Ada' });
    expect(values['state:background:favourite']).toMatchObject({ url: 'offline-images/3.webp' });
  });
});

describe('isLegacyExport', () => {
  it('tells 7.x exports from 8.0 backups', () => {
    expect(isLegacyExport({ theme: 'dark', blur: '5' })).toBe(true);
    expect(isLegacyExport({ version: 8, settings: {} })).toBe(false);
  });
});

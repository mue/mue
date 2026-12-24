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
      textShadow: 'old',
      language: 'zh-Hant',
    });
  });

  it('turns the widget order and custom widgets into placed widgets', () => {
    const { widgets } = legacySettings({
      order: '["quote","time","greeting"]',
      customWidgets: JSON.stringify([
        { key: '1', id: 'notes', name: 'Notes', url: 'https://a.com', position: 'bottom-left' },
        { key: '2', name: 'Board', url: 'https://b.com', position: 'center', renderAbove: true },
      ]),
    });

    const column = widgets.items.filter((item) => item.position === null).map((item) => item.id);

    expect(column.slice(0, 3)).toEqual(['quote', 'time', 'greeting']);
    expect(column.at(-1)).toBe('embed-2');
    expect(widgets.items.map((item) => item.id)).toEqual(
      expect.arrayContaining(['search', 'date']),
    );

    expect(widgets.items.find((item) => item.id === 'embed-1')).toMatchObject({
      type: 'embed',
      position: { anchor: 'bottom-left', x: 20, y: 20 },
      width: 300,
      settings: { name: 'Notes', url: 'https://a.com', renderAbove: false, elementId: 'notes' },
    });
  });

  it('leaves widgets out of presets that do not mention them', () => {
    expect(legacySettings({ zoomClock: '120' }).widgets).toBeUndefined();
  });

  it('keeps old single custom quotes', () => {
    const settings = legacySettings({ customQuote: 'Hello', customQuoteAuthor: 'Ada' });

    expect(settings.quote.custom).toEqual([{ quote: 'Hello', author: 'Ada' }]);
  });

  it('keeps every quote switch an export mentions', () => {
    const off = { quote: 'false', authorLink: 'false', authorImg: 'false', authorDetails: 'false' };

    expect(legacySettings(off).quote).toEqual({
      enabled: false,
      authorLink: false,
      authorImage: false,
      authorDetails: false,
    });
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

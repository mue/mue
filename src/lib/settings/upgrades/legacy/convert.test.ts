import { describe, expect, it } from 'vitest';

import {
  customBackgrounds,
  fromLegacy,
  isLegacyExport,
} from '@/lib/settings/upgrades/legacy/convert';
import { legacySettings } from '@/lib/settings/upgrades/legacy/settings';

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

  it('brings a chosen search engine across, but not the one everybody started with', () => {
    expect(legacySettings({ searchEngine: 'ecosia' }).search).toEqual({ engine: 'ecosia' });
    expect(legacySettings({ searchEngine: 'duckduckgo' }).search).toBeUndefined();

    expect(
      legacySettings({ searchEngine: 'custom', customSearchEngine: 'https://find.example/all' })
        .search,
    ).toEqual({ engine: 'custom', customUrl: 'https://find.example/all?q=%s' });
  });

  it('upgrades version 1 quick links', () => {
    const settings = legacySettings({ quicklinks: '[{"name":"A","url":"a.com","key":"1"}]' });

    expect(settings.quicklinks.links[0]).toMatchObject({ name: 'A', iconType: 'auto', order: 0 });
  });
});

describe('links from 7.6.1', () => {
  const uploaded = {
    key: 'a',
    name: 'A',
    url: 'https://a.com',
    iconType: 'custom_upload',
    iconData: 'data:image/png;base64,AAAA',
  };

  const emoji = { key: 'b', name: 'B', url: 'https://b.com', iconType: 'emoji', icon: '🦊' };
  const saved = JSON.stringify([uploaded, emoji]);

  it('keep their uploaded icons and emojis', () => {
    expect(legacySettings({ quicklinks: saved }).quicklinks.links).toMatchObject([uploaded, emoji]);

    const { 'settings:quicklinks': hidden } = fromLegacy({ applinks: saved });

    expect(hidden).toMatchObject({ appLinks: [uploaded, emoji] });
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
    expect(values['library:enabled']).toMatchObject({ Pack: false });
    expect(values['library:packSettings']).toEqual({ abc: { quality: 'high' } });
    expect(values['stats:data']).toEqual({ 'tabs-opened': 3 });
    expect(values['state:quote:favourite']).toMatchObject({ quote: '"Hi"', author: 'Ada' });
    expect(values['state:background:favourite']).toMatchObject({ url: 'offline-images/3.webp' });
  });
});

describe('settings only older 7.x versions have', () => {
  it('keeps the custom font, unless a newer one was chosen', () => {
    const old = { font: 'Pacifico', fontweight: '700', fontstyle: 'italic' };

    expect(legacySettings(old).app.widgetFont).toEqual({
      family: 'Pacifico',
      weight: '700',
      style: 'italic',
    });

    expect(legacySettings({ ...old, widgetFont: 'Inter' }).app.widgetFont.family).toBe('Inter');
  });

  it('keeps how often the photo and quote change', () => {
    const { background, quote } = legacySettings({
      backgroundchange: '3600000',
      quotechange: 'refresh',
    });

    expect(background.frequency).toBe('hour');
    expect(quote.frequency).toBe('refresh');
    expect(legacySettings({ backgroundchange: '604800000' }).background.frequency).toBe('week');

    expect(
      legacySettings({ backgroundchange: '60000', backgroundFrequency: 'day' }).background
        .frequency,
    ).toBe('day');
  });

  it('keeps links shown as text', () => {
    expect(legacySettings({ quickLinksStyle: 'text' }).quicklinks.style).toBe('text_only');
  });

  it('keeps the cards 7.6.1 showed links on when no style was chosen', () => {
    const styleOf = (flat: Record<string, string>) => legacySettings(flat).quicklinks.style;

    expect(styleOf({ quicklinks: '[]', api_migration_completed: 'true' })).toBe('card');
    expect(styleOf({ quickLinksStyle: 'metro', api_migration_completed: 'true' })).toBe('metro');
    expect(styleOf({ quicklinks: '[]' })).toBeUndefined();
  });

  it('keeps European Portuguese in Portuguese', () => {
    expect(legacySettings({ language: 'pt_PT' }).app.language).toBe('pt');
  });

  it('reads a location that looks like a number as text', () => {
    expect(legacySettings({ location: '90210' }).weather.location).toEqual({ name: '90210' });

    expect(legacySettings({ location: '{"name":"Bath","lat":51}' }).weather.location).toEqual({
      name: 'Bath',
      lat: 51,
    });
  });
});

describe('packs from 7.x', () => {
  const pack = (type: string, id: string) => ({ type, id, name: id });
  const enabledFor = (flat: Record<string, string>) => fromLegacy(flat)['library:enabled'];

  it('keeps the photo service, categories and quality that were chosen', () => {
    const mue = fromLegacy({
      backgroundType: 'api',
      backgroundAPI: 'mue',
      apiQuality: 'original',
      apiCategories: '["nature","food"]',
    });

    expect(mue['library:enabled']).toMatchObject({ d58909e759ec: true, c0094361594f: false });

    expect(mue['library:packSettings']).toMatchObject({
      d58909e759ec: { quality: 'high', categories: 'nature,food' },
    });

    const unsplash = fromLegacy({
      backgroundType: 'api',
      backgroundAPI: 'unsplash',
      unsplashCollections: '123',
    });

    expect(unsplash['library:enabled']).toMatchObject({ d58909e759ec: false, c0094361594f: true });
    expect(unsplash['library:packSettings']).toMatchObject({
      c0094361594f: { collections: '123' },
    });
  });

  it('does not mix the default packs with packs people chose themselves', () => {
    const installed = JSON.stringify([pack('photos', 'london'), pack('quotes', 'stoic')]);

    expect(
      enabledFor({ installed, backgroundType: 'photo_pack', quoteType: 'quote_pack' }),
    ).toMatchObject({ d58909e759ec: false, '0c8a5bdebd13': false, london: true, stoic: true });

    expect(enabledFor({ installed, backgroundType: 'api', quoteType: 'api' })).toMatchObject({
      d58909e759ec: true,
      '0c8a5bdebd13': true,
      london: false,
      stoic: false,
    });
  });

  it('remembers which packs were turned off or removed', () => {
    const values = fromLegacy({
      installed: JSON.stringify([pack('photos', 'd58909e759ec')]),
      enabledPacks: '{"d58909e759ec":false}',
      uninstalledPacks: '["0c8a5bdebd13"]',
    });

    expect(values['library:enabled']).toMatchObject({ d58909e759ec: false });
    expect(values['library:uninstalled']).toEqual(['0c8a5bdebd13']);
  });
});

describe('favourites from 7.x', () => {
  it('keeps dashes in a favourite quote', () => {
    expect(fromLegacy({ favouriteQuote: '"Be kind - always" - Ada' })).toMatchObject({
      'state:quote:favourite': { quote: '"Be kind - always"', author: 'Ada' },
    });
  });

  it('finds bundled photos under their new number', () => {
    const favourite = (number: number, credit: string) => {
      const url = `src/assets/offline-images/${number}.webp`;

      return fromLegacy({ favourite: JSON.stringify({ type: 'api', url, credit }) })[
        'state:background:favourite'
      ];
    };

    expect(favourite(4, 'Andy Vu')).toMatchObject({ url: 'offline-images/3.webp' });
    expect(favourite(3, 'Andy Vu')).toMatchObject({ url: 'offline-images/3.webp' });
    expect(favourite(11, 'Thomas Lipke')).toBeNull();
  });
});

describe('damaged data', () => {
  it('reads what it can and uses defaults for the rest', () => {
    const lists = ['quicklinks', 'applinks', 'todo', 'messages', 'customEvents', 'customQuote'];
    const others = ['installed', 'order', 'statsData', 'achievements', 'backup_settings'];
    const keys = [...lists, ...others, 'favourite', 'enabledPacks', 'quicklinks_config'];

    for (const damaged of ['{"cut off', '{}', '[null]', 'null', '', '5', '"text"']) {
      const flat = Object.fromEntries(keys.map((key) => [key, damaged]));
      const values = fromLegacy({ ...flat, greetingName: 'Ada', notes: 'Remember', zoomClock: '' });

      expect(values).toMatchObject({
        'settings:greeting': { name: 'Ada' },
        'settings:notes': { text: 'Remember' },
        'settings:time': { zoom: 100 },
      });

      expect(values['library:installed']).toEqual([]);
    }
  });

  it('shows the welcome when 7.x would have, and a tour to everyone else', () => {
    expect(fromLegacy({ greetingName: 'Ada' })['state:app']).toMatchObject({
      showWelcome: false,
      tour: 'upgrade',
    });

    expect(fromLegacy({ showWelcome: 'true' })['state:app']).toMatchObject({
      showWelcome: true,
      tour: null,
    });
  });

  it('keeps an uploaded photo saved as a single address', () => {
    expect(customBackgrounds({ customBackground: 'https://a.com/1.png' })).toEqual([
      'https://a.com/1.png',
    ]);

    expect(customBackgrounds({ customBackground: '["a","",null]' })).toEqual(['a']);
    expect(customBackgrounds({ customBackground: '' })).toEqual([]);
  });
});

describe('isLegacyExport', () => {
  it('tells 7.x exports from 8.0 backups', () => {
    expect(isLegacyExport({ theme: 'dark', blur: '5' })).toBe(true);
    expect(isLegacyExport({ version: 8, settings: {} })).toBe(false);
  });
});

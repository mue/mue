import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { uiStore } from '@/lib/ui';

import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { getLibrary } from '@/features/marketplace/library';

const names = () => getLibrary().installed.map((pack) => pack.name);

beforeEach(() => {
  resetStorage();

  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}'))),
  );
});

describe('quote packs', () => {
  const pack = { id: 'q1', name: 'Wise', type: 'quotes', quotes: [{ quote: 'Hi', author: 'A' }] };

  it('installs once, switches to quote packs and forgets the pack on uninstall', () => {
    setSetting('quote.type', 'custom');
    install('quotes', pack);
    install('quotes', pack);
    expect(names()).toEqual(['Wise']);
    expect(getSetting('quote.type')).toBe('quote_pack');
    expect(getLibrary().enabled).toEqual({ q1: true });

    uninstall('quotes', 'Wise');
    expect(getLibrary()).toMatchObject({ installed: [], enabled: {}, uninstalled: ['q1'] });
  });
});

describe('sideloading', () => {
  it('installs packs without an id alongside each other', () => {
    const quotes = [{ quote: 'Hi', author: 'A' }];

    install('quotes', { name: 'First', type: 'quotes', quotes }, { sideload: true });
    install('quotes', { name: 'Second', type: 'quotes', quotes }, { sideload: true });
    install('quotes', { name: 'Second', type: 'quotes', quotes }, { sideload: true });
    expect(names()).toEqual(['First', 'Second']);
    expect(getLibrary().installed[1]?.sideload).toBe(true);
  });
});

describe('photo packs', () => {
  it('switches the background to photo packs and removes only that pack', () => {
    setSetting('background.type', 'colour');
    install('photos', { id: 'a', name: 'A', type: 'photos', photos: [] });
    install('photos', { id: 'b', name: 'B', type: 'photos', photos: [] }, { enabled: false });
    expect(getSetting('background.type')).toBe('photo_pack');
    expect(getLibrary().enabled).toEqual({ a: true, b: false });

    uninstall('photos', 'A');
    expect(names()).toEqual(['B']);
  });
});

describe('preset settings', () => {
  it('applies a 7.x preset and restores the backup on uninstall', () => {
    setSetting('app.theme', 'light');
    const before = uiStore.getState();

    install('settings', {
      name: 'Dark',
      type: 'settings',
      settings: { theme: 'dark', zoomClock: '150' },
    });

    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('time.zoom')).toBe(150);
    expect(uiStore.getState().backgroundRequest).toBe(before.backgroundRequest + 1);
    expect(uiStore.getState().quoteRequest).toBe(before.quoteRequest + 1);

    uninstall('settings', 'Dark');
    expect(getSetting('app.theme')).toBe('light');
    expect(getSetting('time.zoom')).toBe(100);
    expect(getLibrary().presetBackup).toBeNull();
  });
});

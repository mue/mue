import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { uiStore } from '@/lib/ui';

import { install } from '@/features/marketplace/api/install';
import { removePacks, uninstall } from '@/features/marketplace/api/uninstall';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';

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

    uninstall('Wise');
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

    uninstall('A');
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

    uninstall('Dark');
    expect(getSetting('app.theme')).toBe('light');
    expect(getSetting('time.zoom')).toBe(100);
    expect(getLibrary().presetBackup).toBeNull();
  });
});

describe('undoing a removal', () => {
  const photos = (id: string) => ({ id, name: id, type: 'photos', photos: [] });

  it('puts every pack back with its order, on or off state and settings', () => {
    install('photos', photos('a'));
    install('photos', photos('b'), { enabled: false });
    install('quotes', { id: 'q', name: 'q', type: 'quotes', quotes: [] });
    updateLibrary({ packSettings: { b: { api_key: 'secret' } } });

    const before = getLibrary();
    const undo = removePacks(before.installed);

    expect(getLibrary()).toMatchObject({ installed: [], enabled: {}, packSettings: {} });

    undo();
    expect(getLibrary()).toEqual(before);
  });

  it('keeps packs added since and leaves alone packs removed on purpose since', () => {
    install('photos', photos('a'));
    install('photos', photos('b'));
    const undo = uninstall('a');

    uninstall('b');
    install('photos', photos('c'));
    undo?.();
    expect(names()).toEqual(['a', 'c']);
  });

  it('puts back the settings of a preset, but not over a change made since', () => {
    setSetting('app.theme', 'light');
    install('settings', { name: 'Dark', type: 'settings', settings: { theme: 'dark' } });
    const undo = uninstall('Dark');

    setSetting('background.blur', 7);
    undo?.();

    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('background.blur')).toBe(7);
    uninstall('Dark');
    expect(getSetting('app.theme')).toBe('light');
  });
});

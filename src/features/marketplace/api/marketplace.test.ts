import { beforeEach, describe, expect, it, vi } from 'vitest';
import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';

const json = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null');

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}'))),
  );
});

describe('quote packs', () => {
  const pack = {
    id: 'q1',
    name: 'Wise',
    type: 'quotes',
    quotes: [{ quote: 'Hi', author: 'A' }],
  };

  it('installs, switches the quote type and restores it on uninstall', () => {
    localStorage.setItem('quoteType', 'custom');
    install('quotes', pack);
    expect(json('quote_packs')).toEqual(pack.quotes);
    expect(localStorage.getItem('quoteType')).toBe('quote_pack');
    expect(localStorage.getItem('oldQuoteType')).toBe('custom');
    expect(json('enabledPacks')).toEqual({ q1: true });

    install('quotes', pack);
    expect(json('installed')).toHaveLength(1);

    uninstall('quotes', 'Wise');
    expect(localStorage.getItem('quote_packs')).toBeNull();
    expect(localStorage.getItem('quoteType')).toBe('custom');
    expect(json('installed')).toEqual([]);
    expect(json('enabledPacks')).toEqual({});
    expect(json('uninstalledPacks')).toEqual(['q1']);
  });
});

describe('sideloading', () => {
  it('installs packs without an id alongside each other', () => {
    const quotes = [{ quote: 'Hi', author: 'A' }];
    install('quotes', { name: 'First', type: 'quotes', quotes }, true);
    install('quotes', { name: 'Second', type: 'quotes', quotes }, true);
    install('quotes', { name: 'Second', type: 'quotes', quotes }, true);
    expect(json('installed').map((pack: { name: string }) => pack.name)).toEqual([
      'First',
      'Second',
    ]);
    expect(json('installed')[1].sideload).toBe(true);
  });
});

describe('photo packs', () => {
  it('adds photos and removes only that pack', () => {
    localStorage.setItem('backgroundType', 'api');
    const a = { id: 'a', name: 'A', type: 'photos', photos: [{ url: { default: 'a.jpg' } }] };
    const b = { id: 'b', name: 'B', type: 'photos', photos: [{ url: { default: 'b.jpg' } }] };
    install('photos', a);
    install('photos', b, true);
    expect(json('photo_packs')).toHaveLength(2);
    expect(json('installed')[1].sideload).toBe(true);

    uninstall('photos', 'A');
    expect(json('photo_packs')).toEqual(b.photos);
    expect(localStorage.getItem('backgroundType')).toBe('photo_pack');

    uninstall('photos', 'B');
    expect(localStorage.getItem('photo_packs')).toBeNull();
    expect(localStorage.getItem('backgroundType')).toBe('api');
  });
});

describe('preset settings', () => {
  it('applies a preset and restores the backup on uninstall', () => {
    localStorage.setItem('theme', 'light');
    install('settings', { name: 'Dark', type: 'settings', settings: { theme: 'dark' } });
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(localStorage.getItem('showReminder')).toBe('true');

    uninstall('settings', 'Dark');
    expect(localStorage.getItem('theme')).toBe('light');
  });
});

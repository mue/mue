import { beforeEach, describe, expect, it } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { findIcon, iconQuery, originOf } from '@/features/quicklinks/api/icons/find-icon';
import { iconState } from '@/features/quicklinks/state';

beforeEach(() => resetStorage());

function sites(widths: Record<string, number>) {
  const asked: string[] = [];

  const probe = (url: string) => {
    asked.push(url);

    const address = url.includes('gstatic.com')
      ? `google ${new URL(url).searchParams.get('url')}`
      : url;
    const width = widths[address];

    return Promise.resolve(width ? { url: address, width } : null);
  };

  return { probe, asked };
}

describe('findIcon', () => {
  it('uses a sharp favicon.ico without asking anyone else', async () => {
    const { probe, asked } = sites({ 'https://heuro.studio/favicon.ico': 256 });

    expect(await findIcon('https://heuro.studio/work', probe)).toBe(
      'https://heuro.studio/favicon.ico',
    );

    expect(asked.some((url) => url.includes('gstatic'))).toBe(false);
  });

  it('prefers the larger home screen icon to a small favicon', async () => {
    const { probe } = sites({
      'https://a.com/favicon.ico': 32,
      'https://a.com/apple-touch-icon.png': 180,
    });

    expect(await findIcon('a.com', probe)).toBe('https://a.com/apple-touch-icon.png');
  });

  it('asks Google when a site has no icon in the usual places', async () => {
    const { probe } = sites({ 'google https://monzo.com': 128 });

    expect(await findIcon('https://monzo.com/account?id=1', probe)).toBe(
      'google https://monzo.com',
    );
  });

  it('keeps a small favicon rather than the blank globe Google sends', async () => {
    const { probe } = sites({ 'https://a.com/favicon.ico': 16, 'google https://a.com': 16 });

    expect(await findIcon('a.com', probe)).toBe('https://a.com/favicon.ico');
  });

  it('finds nothing when only the blank globe is left', async () => {
    const { probe } = sites({ 'google https://example.com': 16 });

    expect(await findIcon('example.com', probe)).toBeNull();
  });

  it('tries the address with www when the bare one has nothing', async () => {
    const { probe } = sites({ 'https://www.a.com/favicon.ico': 32 });

    expect(await findIcon('a.com', probe)).toBe('https://www.a.com/favicon.ico');
  });

  it('never tells Google about addresses at home', async () => {
    for (const address of ['http://192.168.1.5:8123', 'http://nas:5000', 'http://plex.local']) {
      const { probe, asked } = sites({});

      expect(await findIcon(address, probe)).toBeNull();
      expect(asked).toHaveLength(2);
      expect(asked[0]).toBe(`${address}/favicon.ico`);
    }
  });

  it('knows the Google apps that share one address', async () => {
    const { probe } = sites({});

    expect(await findIcon('https://docs.google.com/spreadsheets/u/0', probe)).toContain('sheets');
    expect(await findIcon('https://docs.google.com/document/d/1', probe)).toContain('docs');
    expect(await findIcon('https://www.google.com/maps', probe)).toContain('maps');
  });
});

it('only reads web addresses', () => {
  expect(originOf('example.com/a')).toBe('https://example.com');
  expect(originOf('chrome://settings')).toBeNull();
  expect(originOf('')).toBeNull();
});

it('remembers icons for a month and looks for missing ones again after a day', () => {
  const days = (count: number) => Date.now() - count * 24 * 60 * 60 * 1000;

  iconState.setState({
    found: {
      'https://a.com': { url: 'a.png', checked: days(20) },
      'https://b.com': { url: 'b.png', checked: days(40) },
      'https://c.com': { url: null, checked: days(0.5) },
      'https://d.com': { url: null, checked: days(2) },
    },
  });

  expect(iconQuery('https://a.com/page').initialData).toBe('a.png');
  expect(iconQuery('b.com').initialData).toBeUndefined();
  expect(iconQuery('c.com').initialData).toBeNull();
  expect(iconQuery('d.com').initialData).toBeUndefined();
});

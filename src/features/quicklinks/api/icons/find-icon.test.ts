import { describe, expect, it } from 'vitest';

import { findIcon, originOf } from '@/features/quicklinks/api/icons/find-icon';

const FINDER = 'https://icons.duckduckgo.com/ip3';

function sites(widths: Record<string, number>) {
  const asked: string[] = [];

  const probe = (url: string) => {
    asked.push(url);

    const width = widths[url];

    return Promise.resolve(width ? { url, width } : null);
  };

  return { probe, asked };
}

describe('findIcon', () => {
  it('uses a sharp favicon.ico without asking anyone else', async () => {
    const { probe, asked } = sites({ 'https://heuro.studio/favicon.ico': 256 });

    expect(await findIcon('https://heuro.studio', probe)).toBe('https://heuro.studio/favicon.ico');

    expect(asked.some((url) => url.startsWith(FINDER))).toBe(false);
  });

  it('prefers the larger home screen icon to a small favicon', async () => {
    const { probe } = sites({
      'https://a.com/favicon.ico': 32,
      'https://a.com/apple-touch-icon.png': 180,
    });

    expect(await findIcon('https://a.com', probe)).toBe('https://a.com/apple-touch-icon.png');
  });

  it('asks DuckDuckGo when a site has no icon in the usual places', async () => {
    const { probe } = sites({ [`${FINDER}/monzo.com.ico`]: 32 });

    expect(await findIcon('https://monzo.com', probe)).toBe(`${FINDER}/monzo.com.ico`);
  });

  it('uses the largest when the site only has a small one', async () => {
    const { probe } = sites({
      'https://a.com/favicon.ico': 16,
      [`${FINDER}/a.com.ico`]: 32,
      'https://b.com/favicon.ico': 32,
      [`${FINDER}/b.com.ico`]: 32,
    });

    expect(await findIcon('https://a.com', probe)).toBe(`${FINDER}/a.com.ico`);
    expect(await findIcon('https://b.com', probe)).toBe('https://b.com/favicon.ico');
  });

  it('never shows the picture DuckDuckGo sends for a site it does not know', async () => {
    const { probe } = sites({
      'https://a.com/favicon.ico': 16,
      [`${FINDER}/a.com.ico`]: 48,
      [`${FINDER}/example.com.ico`]: 48,
    });

    expect(await findIcon('https://a.com', probe)).toBe('https://a.com/favicon.ico');
    expect(await findIcon('https://example.com', probe)).toBeNull();
  });

  it('tries the address with www when the bare one has nothing', async () => {
    const { probe } = sites({ 'https://www.a.com/favicon.ico': 32 });

    expect(await findIcon('https://a.com', probe)).toBe('https://www.a.com/favicon.ico');
  });

  it('never tells anyone about addresses at home', async () => {
    for (const address of ['http://192.168.1.5:8123', 'http://nas:5000', 'http://plex.local']) {
      const { probe, asked } = sites({});

      expect(await findIcon(address, probe)).toBeNull();
      expect(asked).toHaveLength(2);
      expect(asked[0]).toBe(`${address}/favicon.ico`);
    }
  });
});

it('only reads web addresses', () => {
  expect(originOf('example.com/a')).toBe('https://example.com');
  expect(originOf('chrome://settings')).toBeNull();
  expect(originOf('')).toBeNull();
});

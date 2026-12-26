import { beforeEach, expect, test } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  getProxiedImageUrl,
  isProxied,
  withoutProxy,
} from '@/features/marketplace/api/images/image-proxy';

const throughProxy = (url: string) => {
  return `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(url)}`;
};

beforeEach(() => resetStorage());

test('always proxies pictures on Imgur', () => {
  for (const url of [
    'https://i.imgur.com/a.png',
    'https://imgur.com/a.jpg?1',
    'http://I.IMGUR.com/a.webp',
  ]) {
    expect(getProxiedImageUrl(url)).toBe(throughProxy(url));
  }
});

test('leaves other sites alone, including ones that look like Imgur', () => {
  for (const url of [
    'https://images.unsplash.com/a.jpg',
    'https://imgur.com.example.org/a.png',
    'https://i.imgur.com.example.org/a.png',
    'https://notimgur.com/a.png',
    'https://m.imgur.com/a.png',
    'https://example.org/i.imgur.com/a.png',
    'https://i.imgur.com@example.org/a.png',
    'https://example.org/?u=https://i.imgur.com/a.png',
  ]) {
    expect(getProxiedImageUrl(url)).toBe(url);
  }
});

test('proxies every site when the setting is on', () => {
  setSetting('app.imageProxy', true);

  for (const url of ['https://images.unsplash.com/a.jpg?w=1&q=2', 'https://i.imgur.com/a.png']) {
    expect(getProxiedImageUrl(url)).toBe(throughProxy(url));
  }
});

test('never proxies videos, or anything that is not on another site', () => {
  setSetting('app.imageProxy', true);

  for (const url of [
    'https://i.imgur.com/a.mp4',
    'https://i.imgur.com/a.gifv?1',
    'data:image/png;base64,abc',
    'blob:https://example.org/1',
    'chrome-extension://abc/offline-images/1.webp',
    'offline-images/1.webp',
    '//i.imgur.com/a.png',
    'i.imgur.com/a.png',
    '',
  ]) {
    expect(getProxiedImageUrl(url)).toBe(url);
  }

  expect(getProxiedImageUrl(undefined)).toBeUndefined();
});

test('never proxies twice, and finds the original address again', () => {
  setSetting('app.imageProxy', true);

  const url = 'https://i.imgur.com/a.png?b=1&c=2';
  const proxied = getProxiedImageUrl(url);

  expect(getProxiedImageUrl(proxied)).toBe(proxied);
  expect(isProxied(proxied)).toBe(true);
  expect(isProxied(url)).toBe(false);
  expect(withoutProxy(proxied)).toBe(url);
  expect(withoutProxy(url)).toBe(url);
});

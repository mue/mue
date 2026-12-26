import { beforeEach, expect, it } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { fontAddress, fontStack, loadFont } from '@/features/settings/api/look/fonts';

const loaded = () => {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link[data-font]')].map((link) => {
    return `${link.dataset.font} from ${new URL(link.href).hostname}`;
  });
};

beforeEach(() => {
  resetStorage();
  document.head.replaceChildren();
});

it('loads a font once, from the source people chose', () => {
  loadFont('Open Sans');
  loadFont('Open Sans');
  expect(loaded()).toEqual(['Open Sans from fonts.googleapis.com']);

  setSetting('app.fontSource', 'bunny');
  loadFont('Open Sans');
  expect(loaded()).toEqual(['Open Sans from fonts.bunny.net']);
});

it.each(['', 'system-ui', 'monospace'])('never asks for %j', (family) => {
  loadFont(family);
  expect(loaded()).toEqual([]);
});

it('asks for nothing in offline mode', () => {
  setSetting('app.offlineMode', true);
  loadFont('Open Sans');
  expect(loaded()).toEqual([]);
});

it('asks for only the letters and styles needed', () => {
  expect(fontAddress('google', ['Anton'], { styles: 'wght@400', letters: 'a b' })).toBe(
    'https://fonts.googleapis.com/css2?family=Anton:wght@400&text=a%20b&display=swap',
  );
});

it('quotes the names of fonts, but not of the generic ones', () => {
  expect(fontStack('Open Sans')).toMatch(/^'Open Sans', /);
  expect(fontStack('system-ui')).toMatch(/^system-ui, /);
});

import { getSetting } from '@/lib/settings';

import names from '@/features/settings/api/look/font-names.json';

const SOURCES = {
  google: 'https://fonts.googleapis.com/css2',
  bunny: 'https://fonts.bunny.net/css2',
};

const NORMAL = [100, 200, 300, 400, 500, 600, 700, 800].map((weight) => `0,${weight}`);
const ITALIC = [100, 200, 300, 400, 500, 600, 700, 800].map((weight) => `1,${weight}`);
const EVERY_STYLE = `ital,wght@${[...NORMAL, ...ITALIC].join(';')}`;

export const FONT_SOURCES = ['google', 'bunny'] as const satisfies (keyof typeof SOURCES)[];

export type FontSource = (typeof FONT_SOURCES)[number];

export const DEVICE_FONTS = ['system-ui', 'ui-rounded', 'serif', 'monospace', 'cursive'] as const;

export const FONT_NAMES: string[] = names;

export const isOnDevice = (family: string) => (DEVICE_FONTS as readonly string[]).includes(family);

export const fontStack = (family: string) => {
  return `${isOnDevice(family) ? family : `'${family}'`}, 'Lexend Deca', sans-serif`;
};

export function fontAddress(
  source: FontSource,
  families: string[],
  { styles = EVERY_STYLE, letters = '' } = {},
) {
  const query = families.map((family) => `family=${encodeURIComponent(family)}:${styles}`);

  if (letters) {
    query.push(`text=${encodeURIComponent(letters)}`);
  }

  return `${SOURCES[source] ?? SOURCES.google}?${query.join('&')}&display=swap`;
}

export function addressOfFont(family: string) {
  return !family || isOnDevice(family) || getSetting('app.offlineMode')
    ? null
    : fontAddress(getSetting('app.fontSource'), [family]);
}

export function loadFont(family: string) {
  const href = addressOfFont(family);

  if (!href) {
    return;
  }

  const links = [...document.head.querySelectorAll<HTMLLinkElement>('link[data-font]')];
  const existing = links.find(({ dataset }) => dataset.font === family);

  if (existing?.href === href) {
    return;
  }

  const link = existing ?? document.createElement('link');

  link.rel = 'stylesheet';
  link.dataset.font = family;
  link.href = href;
  document.head.append(link);
}

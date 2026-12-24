import type { CSSProperties } from 'react';

import { unsetFont } from '@/features/settings/app-settings';
import { pageSurface, type Surface } from '@/features/settings/surface';

export const widgetAppearance = {
  font: unsetFont,
  colour: '',
  surface: { custom: false, ...pageSurface },
  css: '',
};

export const appearanceSharing = {
  font: 'look',
  colour: 'look',
  surface: 'look',
  css: 'private',
} as const;

export const appearanceChoices = {
  'surface.background': ['glass', 'solid', 'none'],
  'surface.shadow': ['none', 'soft', 'strong'],
} as const;

export const SURFACE_RANGES = {
  opacity: [0, 100],
  blur: [0, 50],
  radius: [0, 60],
  border: [0, 10],
  padding: [0, 80],
} as const;

const SHADOWS = {
  none: '0 0 #0000',
  soft: '0 4px 16px rgb(0 0 0 / 20%)',
  strong: '0 12px 40px rgb(0 0 0 / 45%)',
};

const COLOUR = /^(#[\da-f]{3,8}|rgba?\([\d\s.,%/]+\))$/i;

const safeColour = (value: string) => (COLOUR.test(value) ? value : '');

const amount = (surface: Surface, key: keyof typeof SURFACE_RANGES) => {
  const [min, max] = SURFACE_RANGES[key];

  return Math.min(max, Math.max(min, surface[key]));
};

const fade = (colour: string, percent: number) => {
  return `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
};

function channelsOf(colour: string) {
  if (!colour.startsWith('#')) {
    return (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  }

  const digits = colour.length < 6 ? colour.slice(1).replace(/./g, '$&$&') : colour.slice(1);

  return [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16));
}

export function readableOn(colour: string) {
  const [red = 0, green = 0, blue = 0] = channelsOf(colour);

  return (red * 299 + green * 587 + blue * 114) / 1000 >= 140 ? '#000000' : '#ffffff';
}

const textVars = (colour: string) => ({
  '--glass-foreground': colour,
  '--glass-muted': fade(colour, 70),
  '--glass-soft': fade(colour, 85),
});

const THEME_TEXT = {
  '--glass-foreground': 'var(--glass-ink)',
  '--glass-muted': 'var(--glass-ink-muted)',
  '--glass-soft': 'var(--glass-ink-soft)',
};

export function surfaceVars(surface: Surface): CSSProperties {
  const { background, shadow } = surface;
  const colour = safeColour(surface.colour);
  const borderColour = safeColour(surface.borderColour);

  if (background === 'none') {
    return {
      '--glass': 'transparent',
      '--glass-blur': '0px',
      '--glass-border': '0px',
      '--glass-shadow': SHADOWS.none,
      '--glass-radius': `${amount(surface, 'radius')}px`,
      ...textVars('#ffffff'),
    } as CSSProperties;
  }

  const solid = background === 'solid';

  return {
    '--glass': fade(colour || 'var(--glass-tint)', solid ? 100 : amount(surface, 'opacity')),
    '--glass-blur': `${solid ? 0 : amount(surface, 'blur')}px`,
    '--glass-border': `${amount(surface, 'border')}px`,
    '--glass-shadow': SHADOWS[shadow] ?? SHADOWS.none,
    '--glass-radius': `${amount(surface, 'radius')}px`,
    '--glass-ring': borderColour || 'var(--glass-edge)',
    ...(colour ? textVars(readableOn(colour)) : THEME_TEXT),
  } as CSSProperties;
}

const isUntouched = (surface: Surface) => {
  return Object.entries(pageSurface).every(([key, value]) => {
    return key === 'padding' || surface[key as keyof Surface] === value;
  });
};

export const pageVars = (surface: Surface): CSSProperties => {
  return isUntouched(surface) ? {} : surfaceVars(surface);
};

type Appearance = { colour?: string; surface?: Surface & { custom: boolean } };

export function widgetVars({ colour = '', surface }: Appearance): CSSProperties {
  const text = safeColour(colour);

  return {
    ...(surface?.custom && surfaceVars(surface)),
    ...(text && { ...textVars(text), color: text }),
  };
}

export const boxPadding = (surface: Surface) => amount(surface, 'padding');

import { describe, expect, it } from 'vitest';

import { channelsOf, contrast, readableOn } from '@/features/settings/api/theme/contrast';
import {
  accentColours,
  paletteColours,
  shadeOf,
  themeNameOf,
  themeStyles,
} from '@/features/settings/api/theme/theme';
import { appSettings } from '@/features/settings/app-settings';

const STEPS = [0, 51, 102, 153, 204, 255];

const everyColour = STEPS.flatMap((red) => {
  return STEPS.flatMap((green) => STEPS.map((blue) => [red, green, blue]));
});

const hex = (channels: number[]) => {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
};

const between = (one: string, other: string) => contrast(channelsOf(one), channelsOf(other));

describe('text on a colour', () => {
  it('can always be read', () => {
    expect(readableOn('#ffee00')).toBe('#000000');
    expect(readableOn('#fff')).toBe('#000000');
    expect(readableOn('#102030')).toBe('#ffffff');
    expect(readableOn('rgb(250, 250, 250)')).toBe('#000000');

    for (const middle of ['#d9534f', '#808080', '#4a90d9']) {
      expect(readableOn(middle)).toBe('#000000');
    }

    for (const colour of everyColour.map(hex)) {
      expect(between(readableOn(colour), colour)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('an accent', () => {
  it.each([
    ['light', '#ffffff', '#f0f0f0'],
    ['dark', '#151515', '#262626'],
  ] as const)('can be seen in the %s theme, whatever it is', (theme, card, quiet) => {
    for (const colour of everyColour.map(hex)) {
      const colours = accentColours(colour, theme)!;

      expect(between(colours['--brand'], card)).toBeGreaterThanOrEqual(3);
      expect(between(colours['--brand-ink'], quiet)).toBeGreaterThanOrEqual(4.5);

      expect(between(colours['--primary-foreground'], colours['--primary'])).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it('keeps the handle of a switch apart from a pale colour', () => {
    expect(accentColours('#ffffff', 'dark')?.['--knob']).toBe('#000000');
    expect(accentColours('#ff5c25', 'dark')?.['--knob']).toBe('#ffffff');
  });

  it('stays exactly as chosen when it can be seen', () => {
    expect(accentColours('#5a4fcf', 'light')?.['--brand']).toBe('rgb(90 79 207)');
  });

  it('adds nothing until one is chosen, or when it is not a colour', () => {
    const { theme, palette } = appSettings;
    const stylesOf = (accent: string) => themeStyles({ theme, palette, accent });

    expect(stylesOf('')).toBe('');
    expect(stylesOf('red;}body{display:none')).toBe('');
    expect(stylesOf('#5a4fcf')).toContain(':where(.dark){--brand:');
  });
});

describe('a theme of your own', () => {
  it.each([
    ['', ''],
    ['#808080', '#808080'],
    ['#00ff00', '#ff00ff'],
  ])('can be read on any background, with text %s and accent %s', (text, accent) => {
    for (const background of everyColour.map(hex)) {
      const colours = paletteColours({ background, text, accent })!;

      expect(between(colours['--foreground'], colours['--card'])).toBeGreaterThanOrEqual(4.5);
      expect(between(colours['--foreground'], colours['--muted'])).toBeGreaterThanOrEqual(4.5);

      expect(between(colours['--muted-foreground'], colours['--secondary'])).toBeGreaterThanOrEqual(
        4.5,
      );

      expect(between(colours['--brand'], colours['--card'])).toBeGreaterThanOrEqual(3);
      expect(between(colours['--brand-ink'], colours['--muted'])).toBeGreaterThanOrEqual(4.5);

      for (const ink of ['--glass-ink', '--glass-ink-muted', '--glass-ink-soft'] as const) {
        expect(between(colours[ink]!, colours['--glass-tint']!)).toBeGreaterThanOrEqual(4.5);
        expect(between(colours[ink]!, colours['--glass-button-hover']!)).toBeGreaterThanOrEqual(
          4.5,
        );
      }

      for (const name of [
        '--success',
        '--destructive',
        '--syntax-text',
        '--syntax-property',
        '--syntax-number',
      ] as const) {
        expect(between(colours[name], colours['--card'])).toBeGreaterThanOrEqual(4.5);
        expect(between(colours[name], colours['--muted'])).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('gives widgets some of its accent', () => {
    const blue = paletteColours({ background: '#0f1424', text: '', accent: '#8ab4ff' })!;
    const red = paletteColours({ background: '#0f1424', text: '', accent: '#ff5c5c' })!;

    expect(blue['--glass-tint']).not.toBe(red['--glass-tint']);
    expect(blue['--glass-edge']).not.toBe(red['--glass-edge']);
  });

  it('leaves widgets alone when it is only for settings', () => {
    const colours = paletteColours(appSettings.palette, false)!;

    expect(Object.keys(colours).filter((name) => /glass|page/.test(name))).toEqual([]);
    expect(colours).toHaveProperty('--card');
  });

  it('only colours the text on the photo when that text stays pale', () => {
    const { palette } = appSettings;
    const dark = paletteColours({ ...palette, background: '#002b36', text: '#93a1a1' })!;
    const light = paletteColours({ ...palette, background: '#fbf7ee', text: '#2b2723' })!;

    expect(between(dark['--page-text']!, '#000000')).toBeGreaterThanOrEqual(12);
    expect(light).not.toHaveProperty('--page-text');
  });

  it('counts as light or dark by its background', () => {
    const { palette } = appSettings;

    expect(shadeOf({ theme: 'custom', palette })).toBe('dark');
    expect(shadeOf({ theme: 'custom', palette: { ...palette, background: '#fbf7ee' } })).toBe(
      'light',
    );
  });

  it('names a theme from Discover until its colours change', () => {
    const palette = { background: '#282c34', text: '#abb2bf', accent: '#61afef' };
    const galleryTheme = { name: 'One Dark', ...palette };
    const edited = { ...palette, accent: '#ff0000' };

    expect(themeNameOf({ theme: 'custom', palette, galleryTheme })).toBe('One Dark');
    expect(themeNameOf({ theme: 'custom', palette: edited, galleryTheme })).toBe('');
    expect(themeNameOf({ theme: 'dark', palette, galleryTheme })).toBe('');
    expect(themeNameOf(appSettings)).toBe('');
  });

  it('never puts anything but colours on the page', () => {
    const palette = { background: 'red;}body{display:none', text: '', accent: '' };

    expect(themeStyles({ theme: 'custom', palette, accent: '' })).toBe('');
  });
});

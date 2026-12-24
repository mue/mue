import { describe, expect, it } from 'vitest';

import {
  accentColours,
  accentStyles,
  channelsOf,
  contrast,
  readableOn,
} from '@/features/settings/api/contrast';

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

  it('stays exactly as chosen when it can be seen', () => {
    expect(accentColours('#5a4fcf', 'light')?.['--brand']).toBe('rgb(90 79 207)');
  });

  it('adds nothing until one is chosen, or when it is not a colour', () => {
    expect(accentStyles('')).toBe('');
    expect(accentStyles('red;}body{display:none')).toBe('');
    expect(accentStyles('#5a4fcf')).toContain(':where(.dark){--brand:');
  });
});

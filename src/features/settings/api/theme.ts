import {
  accentColours,
  paletteColours,
  readableOn,
  type Palette,
} from '@/features/settings/api/contrast';

export type Theme = 'auto' | 'light' | 'dark' | 'custom';
type Themed = { theme: Theme; palette: Palette };

export function shadeOf({ theme, palette }: Themed): 'light' | 'dark' {
  if (theme === 'custom') {
    return readableOn(palette.background) === '#ffffff' ? 'dark' : 'light';
  }

  if (theme !== 'auto') {
    return theme;
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const themeColours = (app: Themed & { accent: string }) => {
  return app.theme === 'custom'
    ? paletteColours(app.palette)
    : accentColours(app.accent, shadeOf(app));
};

const rule = (selector: string, colours: Record<string, string> | null) => {
  return colours
    ? `${selector}{${Object.entries(colours)
        .map((pair) => pair.join(':'))
        .join(';')}}`
    : '';
};

export function themeStyles({ theme, palette, accent }: Themed & { accent: string }) {
  return theme === 'custom'
    ? rule(':root,.dark', paletteColours(palette))
    : rule(':where(:root)', accentColours(accent, 'light')) +
        rule(':where(.dark)', accentColours(accent, 'dark'));
}

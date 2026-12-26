import {
  BLACK,
  channelsOf,
  contrast,
  isHex,
  mix,
  readable,
  readableOn,
  rgb,
  visibleOn,
  WHITE,
  type Channels,
} from '@/features/settings/api/theme/contrast';

export const ORANGE = '#ff5c25';

function accentOn(accent: string, card: Channels, quiet: Channels) {
  const colour = channelsOf(accent);

  const fill = visibleOn(colour, card, 3);
  const ink = rgb(visibleOn(colour, quiet, 4.5));

  return {
    '--brand': rgb(fill),
    '--primary': rgb(fill),
    '--primary-foreground': readable(fill),
    '--brand-ink': ink,
    '--ring': ink,
    '--knob': contrast(fill, WHITE) < 1.5 ? '#000000' : '#ffffff',
  };
}

const BEHIND = {
  light: [WHITE, channelsOf('#f0f0f0')],
  dark: [channelsOf('#151515'), channelsOf('#262626')],
} as const;

export function accentColours(accent: string, theme: keyof typeof BEHIND) {
  const [card, quiet] = BEHIND[theme];

  return isHex(accent) ? accentOn(accent, card, quiet) : null;
}

export type Palette = { background: string; text: string; accent: string };
export type GalleryTheme = Palette & { name: string };

type Named = { theme: Theme; palette: Palette; galleryTheme: GalleryTheme };

export function themeNameOf({ theme, palette, galleryTheme }: Named) {
  const unchanged = (['background', 'text', 'accent'] as const).every((part) => {
    return palette[part].toLowerCase() === galleryTheme[part].toLowerCase();
  });

  return theme === 'custom' && unchanged ? galleryTheme.name : '';
}

function widgetColours(card: Channels, words: Channels, accent: Channels) {
  const dark = readable(card) === '#ffffff';

  const [end, away] = dark ? [WHITE, BLACK] : [BLACK, WHITE];
  const isClear = (colour: Channels) => contrast(colour, end) >= 4.6;

  const mixed = mix(card, accent, dark ? 18 : 10);
  const tint = isClear(mixed) ? mixed : card;
  const lifted = mix(tint, accent, 12);
  const raised = isClear(lifted) ? lifted : mix(tint, away, 9);
  const behind = contrast(raised, end) < contrast(tint, end) ? raised : tint;

  const ink = visibleOn(words, behind, 4.5);

  return {
    '--glass': `rgb(${tint.join(' ')} / 70%)`,
    '--glass-tint': rgb(tint),
    '--glass-ink': rgb(ink),
    '--glass-ink-muted': rgb(visibleOn(mix(ink, tint, 28), behind, 4.5)),
    '--glass-ink-soft': rgb(visibleOn(mix(ink, tint, 12), behind, 4.5)),
    '--glass-edge': rgb(mix(tint, accent, 30)),
    '--glass-button': rgb(tint),
    '--glass-button-hover': rgb(raised),
  };
}

const READABLE_ON_PHOTOS = 12;

const pageText = (chosen: Channels | null, accent: string) => {
  const tinted = isHex(accent) ? mix(WHITE, channelsOf(accent), 22) : WHITE;

  return rgb(visibleOn(chosen ?? tinted, BLACK, READABLE_ON_PHOTOS));
};

export function paletteColours({ background, text, accent }: Palette, onWidgets = true) {
  if (!isHex(background)) {
    return null;
  }

  const card = channelsOf(background);
  const dark = readable(card) === '#ffffff';

  const chosen = isHex(text) ? channelsOf(text) : mix(dark ? WHITE : BLACK, card, 8);
  const [end, away] = dark ? [WHITE, BLACK] : [BLACK, WHITE];
  const towards = mix(card, chosen, dark ? 9 : 6);

  const isClear = contrast(towards, end) >= 4.6;
  const quiet = isClear ? towards : mix(card, away, 9);
  const behind = contrast(quiet, end) < contrast(card, end) ? quiet : card;

  const strong = visibleOn(chosen, behind, 4.5);
  const soft = visibleOn(mix(strong, card, 32), behind, 4.5);

  const seen = (onDark: string, onLight: string) => {
    return visibleOn(channelsOf(dark ? onDark : onLight), behind, 4.5);
  };

  const danger = seen('#ef5350', '#c62a2a');

  const page = rgb(dark ? mix(card, BLACK, 24) : card);
  const panel = rgb(card);
  const fill = rgb(quiet);
  const words = rgb(strong);
  const quietWords = rgb(soft);
  const line = rgb(mix(card, strong, 14));

  return {
    ...accentOn(isHex(accent) ? accent : ORANGE, card, behind),
    '--background': page,
    '--sidebar': page,
    '--card': panel,
    '--popover': panel,
    '--modal': panel,
    '--modal-secondary': panel,
    '--secondary': fill,
    '--muted': fill,
    '--accent': fill,
    '--modal-active': fill,
    '--sidebar-accent': fill,
    '--foreground': words,
    '--card-foreground': words,
    '--popover-foreground': words,
    '--secondary-foreground': words,
    '--accent-foreground': words,
    '--sidebar-foreground': words,
    '--sidebar-accent-foreground': words,
    '--muted-foreground': quietWords,
    '--border': line,
    '--sidebar-border': line,
    '--input': rgb(mix(card, strong, 26)),
    '--destructive': rgb(danger),
    '--destructive-foreground': readable(danger),
    '--success': rgb(seen('#2ed573', '#1f8a4c')),
    '--syntax-text': rgb(seen('#5ee9b5', '#007a55')),
    '--syntax-property': rgb(seen('#74d4ff', '#0069a8')),
    '--syntax-number': rgb(seen('#ffd230', '#a34700')),
    ...(onWidgets && widgetColours(card, strong, isHex(accent) ? channelsOf(accent) : card)),
    ...(onWidgets && dark && { '--page-text': pageText(isHex(text) ? chosen : null, accent) }),
  };
}

export type Theme = 'auto' | 'light' | 'dark' | 'custom';
type Themed = { theme: Theme; palette: Palette; themeWidgets?: boolean };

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
    ? paletteColours(app.palette, app.themeWidgets)
    : accentColours(app.accent, shadeOf(app));
};

const rule = (selector: string, colours: Record<string, string> | null) => {
  return colours
    ? `${selector}{${Object.entries(colours)
        .map((pair) => pair.join(':'))
        .join(';')}}`
    : '';
};

export function themeStyles({ theme, palette, accent, themeWidgets }: Themed & { accent: string }) {
  return theme === 'custom'
    ? rule(':root,.dark', paletteColours(palette, themeWidgets))
    : rule(':where(:root)', accentColours(accent, 'light')) +
        rule(':where(.dark)', accentColours(accent, 'dark'));
}

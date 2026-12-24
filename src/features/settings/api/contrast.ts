type Channels = number[];

export function channelsOf(colour: string): Channels {
  if (!colour.startsWith('#')) {
    return (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  }

  const digits = colour.length < 6 ? colour.slice(1).replace(/./g, '$&$&') : colour.slice(1);

  return [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16));
}

const luminance = (channels: Channels) => {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const part = channel / 255;

    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const contrast = (one: Channels, other: Channels) => {
  const [low = 0, high = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);

  return (high + 0.05) / (low + 0.05);
};

const BLACK = [0, 0, 0];
const WHITE = [255, 255, 255];

const readable = (channels: Channels) => {
  return contrast(channels, BLACK) >= contrast(channels, WHITE) ? '#000000' : '#ffffff';
};

export const readableOn = (colour: string) => readable(channelsOf(colour));

function visibleOn(colour: Channels, behind: Channels, wanted: number) {
  const end = readable(behind) === '#000000' ? BLACK : WHITE;
  let result = colour;

  for (let step = 1; contrast(result, behind) < wanted; step += 1) {
    result = colour.map((channel, index) => {
      return Math.round(channel + (end[index]! - channel) * (step / 50));
    });
  }

  return result;
}

const rgb = (channels: Channels) => `rgb(${channels.join(' ')})`;

const HEX = /^#[\da-f]{6}$/i;

export const isHex = (value: unknown) => typeof value === 'string' && HEX.test(value);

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
  };
}

const BEHIND = {
  light: [WHITE, channelsOf('#f0f0f0')],
  dark: [channelsOf('#151515'), channelsOf('#262626')],
} as const;

export function accentColours(accent: string, theme: keyof typeof BEHIND) {
  const [card, quiet] = BEHIND[theme];

  return HEX.test(accent) ? accentOn(accent, card, quiet) : null;
}

const mix = (one: Channels, other: Channels, percent: number) => {
  return one.map((channel, index) => {
    return Math.round(channel + (other[index]! - channel) * (percent / 100));
  });
};

export type Palette = { background: string; text: string; accent: string };

export function paletteColours({ background, text, accent }: Palette) {
  if (!HEX.test(background)) {
    return null;
  }

  const card = channelsOf(background);
  const dark = readable(card) === '#ffffff';

  const chosen = HEX.test(text) ? channelsOf(text) : mix(dark ? WHITE : BLACK, card, 8);
  const [end, away] = dark ? [WHITE, BLACK] : [BLACK, WHITE];
  const towards = mix(card, chosen, dark ? 9 : 6);

  const isClear = contrast(towards, end) >= 4.6;
  const quiet = isClear ? towards : mix(card, away, 9);
  const behind = contrast(quiet, end) < contrast(card, end) ? quiet : card;

  const strong = visibleOn(chosen, behind, 4.5);
  const soft = visibleOn(mix(strong, card, 32), behind, 4.5);
  const danger = visibleOn(channelsOf(dark ? '#ef5350' : '#c62a2a'), behind, 4.5);

  const page = rgb(dark ? mix(card, BLACK, 24) : card);
  const panel = rgb(card);
  const fill = rgb(quiet);
  const words = rgb(strong);
  const quietWords = rgb(soft);
  const line = rgb(mix(card, strong, 14));

  return {
    ...accentOn(HEX.test(accent) ? accent : '#ff5c25', card, behind),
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
    '--glass': `rgb(${card.join(' ')} / 70%)`,
    '--glass-tint': panel,
    '--glass-ink': words,
    '--glass-ink-muted': quietWords,
    '--glass-ink-soft': rgb(mix(strong, card, 12)),
    '--glass-edge': line,
    '--glass-button': panel,
    '--glass-button-hover': fill,
  };
}

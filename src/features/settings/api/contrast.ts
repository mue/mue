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

const BEHIND = {
  light: { card: '#ffffff', quiet: '#f0f0f0' },
  dark: { card: '#151515', quiet: '#262626' },
};

export function accentColours(accent: string, theme: keyof typeof BEHIND) {
  if (!/^#[\da-f]{6}$/i.test(accent)) {
    return null;
  }

  const { card, quiet } = BEHIND[theme];
  const colour = channelsOf(accent);

  const fill = visibleOn(colour, channelsOf(card), 3);
  const ink = rgb(visibleOn(colour, channelsOf(quiet), 4.5));

  return {
    '--brand': rgb(fill),
    '--primary': rgb(fill),
    '--primary-foreground': readable(fill),
    '--brand-ink': ink,
    '--ring': ink,
  };
}

const rule = (selector: string, colours: Record<string, string> | null) => {
  return colours
    ? `:where(${selector}){${Object.entries(colours)
        .map((pair) => pair.join(':'))
        .join(';')}}`
    : '';
};

export const accentStyles = (accent: string) => {
  return (
    rule(':root', accentColours(accent, 'light')) + rule('.dark', accentColours(accent, 'dark'))
  );
};

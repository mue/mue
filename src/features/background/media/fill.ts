export type FillType = 'solid' | 'linear' | 'radial';
export type Stop = { colour: string; at: number };
export type Fill = { type: FillType; angle: number; stops: Stop[] };

const STOP = /(rgba?\([^)]*\)|#[\da-f]{3,8}\b)\s*([\d.]+%)?/gi;

const hex = (channel: number) => {
  return Math.round(Math.min(255, Math.max(0, channel)))
    .toString(16)
    .padStart(2, '0');
};

function toHex(colour: string) {
  if (colour.startsWith('#')) {
    const digits = colour.slice(1).toLowerCase();

    return digits.length < 6
      ? `#${[...digits.slice(0, 3)].map((digit) => digit + digit).join('')}`
      : `#${digits.slice(0, 6)}`;
  }

  const [red = 0, green = 0, blue = 0, alpha = 1] = (colour.match(/[\d.]+/g) ?? []).map(Number);

  return `#${[red, green, blue].map((channel) => hex(channel * alpha)).join('')}`;
}

export const spread = (colours: string[]): Stop[] => {
  return colours.map((colour, index) => ({
    colour,
    at: Math.round((index / Math.max(1, colours.length - 1)) * 100),
  }));
};

function typeOf(value: string): FillType {
  if (value.includes('radial-gradient')) {
    return 'radial';
  }

  return value.includes('linear-gradient') ? 'linear' : 'solid';
}

export function parseFill(value: string): Fill {
  const found = [...value.matchAll(STOP)];
  const even = spread(found.map(([, colour]) => toHex(colour!)));
  const stops = even.map((stop, index) => {
    const at = found[index]?.[2];

    return at ? { ...stop, at: parseFloat(at) } : stop;
  });

  return {
    type: typeOf(value),
    angle: Number(/(-?[\d.]+)deg/.exec(value)?.[1] ?? 180),
    stops: stops.length ? stops : [{ colour: '#000000', at: 0 }],
  };
}

export function formatFill({ type, angle, stops }: Fill) {
  if (type === 'solid') {
    return stops[0]!.colour;
  }

  const list = stops.map(({ colour, at }) => `${colour} ${at}%`).join(', ');

  return type === 'linear'
    ? `linear-gradient(${angle}deg, ${list})`
    : `radial-gradient(circle, ${list})`;
}

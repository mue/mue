export type Hsv = { hue: number; saturation: number; value: number };

const clamp = (number: number, max = 100) => Math.min(max, Math.max(0, number));

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const toHex = (parts: number[]) => {
  return `#${parts.map((part) => Math.round(clamp(part, 255)).toString(16).padStart(2, '0')).join('')}`;
};

export function parseColour(text: string) {
  const typed = text.trim().toLowerCase();
  const digits = /^#?([\da-f]{3}|[\da-f]{6})$/.exec(typed)?.[1];

  if (digits) {
    return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits}`;
  }

  const numbers = /^(?:rgb\()?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/.exec(typed);

  return numbers ? toHex(numbers.slice(1).map(Number)) : null;
}

export function hexToHsv(hex: string): Hsv {
  const [red = 0, green = 0, blue = 0] = channels(hex).map((channel) => channel / 255);

  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);

  const sector = () => {
    if (range === 0) {
      return 0;
    }

    if (max === red) {
      return ((green - blue) / range + 6) % 6;
    }

    return max === green ? (blue - red) / range + 2 : (red - green) / range + 4;
  };

  return {
    hue: sector() * 60,
    saturation: max === 0 ? 0 : (range / max) * 100,
    value: max * 100,
  };
}

export function hsvToHex({ hue, saturation, value }: Hsv) {
  const channel = (offset: number) => {
    const position = (offset + hue / 60) % 6;
    const shade = Math.max(0, Math.min(position, 4 - position, 1));

    return (value / 100) * (1 - (saturation / 100) * shade) * 255;
  };

  return toHex([channel(5), channel(3), channel(1)]);
}

export function mix(from: string, to: string, amount: number) {
  const target = channels(to);

  return toHex(
    channels(from).map((channel, index) => {
      return channel + (target[index]! - channel) * amount;
    }),
  );
}

export { clamp };

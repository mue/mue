import { type Channels, channelsOf, mix } from '@/features/settings/api/theme/contrast';

export type MapColours = {
  land: string;
  water: string;
  quiet: string;
  road: string;
  casing: string;
  line: string;
  text: string;
};

const FALLBACK = { card: '#ffffff', ink: '#14110f', brand: '#ff5c25' };

const WATER_ACCENT = 14;
const ROAD_INK = 9;
const CASING_INK = 15;
const LINE_INK = 38;
const LAND_SHADE = 4;

const toCss = (channels: Channels) => `rgb(${channels.join(', ')})`;

function readToken(style: CSSStyleDeclaration, name: string, fallback: string) {
  const value = style.getPropertyValue(name).trim();

  return channelsOf(value || fallback);
}

export function mapColours(element: Element): MapColours {
  const style = getComputedStyle(element);

  const card = readToken(style, '--card', FALLBACK.card);
  const ink = readToken(style, '--foreground', FALLBACK.ink);
  const brand = readToken(style, '--brand', FALLBACK.brand);

  const water = mix(mix(card, ink, 6), brand, WATER_ACCENT);

  return {
    land: toCss(card),
    water: toCss(water),
    quiet: toCss(mix(card, ink, LAND_SHADE)),
    road: toCss(mix(card, ink, ROAD_INK)),
    casing: toCss(mix(card, ink, CASING_INK)),
    line: toCss(mix(card, ink, LINE_INK)),
    text: toCss(ink),
  };
}

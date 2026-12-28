import type { Map as MapView } from 'maplibre-gl';

import { channelsOf, mix, type Channels } from '@/features/settings/api/theme/contrast';

type MapColours = {
  land: string;
  water: string;
  quiet: string;
  road: string;
  casing: string;
  line: string;
  marker: string;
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

  const land = card;
  const water = mix(mix(card, ink, 6), brand, WATER_ACCENT);

  return {
    land: toCss(land),
    water: toCss(water),
    quiet: toCss(mix(land, ink, LAND_SHADE)),
    road: toCss(mix(land, ink, ROAD_INK)),
    casing: toCss(mix(land, ink, CASING_INK)),
    line: toCss(mix(land, ink, LINE_INK)),
    marker: toCss(brand),
  };
}

function colourFor(
  layer: { id: string; type: string; 'source-layer'?: string },
  colours: MapColours,
) {
  const source = layer['source-layer'];

  if (layer.type === 'background') {
    return colours.land;
  }

  if (source === 'water' || source === 'waterway') {
    return colours.water;
  }

  if (source === 'boundary') {
    return colours.line;
  }

  if (
    source === 'building' ||
    source === 'park' ||
    source === 'landuse' ||
    source === 'landcover'
  ) {
    return colours.quiet;
  }

  if (source === 'transportation' || source === 'aeroway') {
    return layer.id.includes('casing') ? colours.casing : colours.road;
  }

  return null;
}

export function paintMap(map: MapView, colours: MapColours) {
  for (const layer of map.getStyle()?.layers ?? []) {
    const colour = colourFor(layer, colours);

    if (!colour) {
      continue;
    }

    if (layer.type === 'background') {
      map.setPaintProperty(layer.id, 'background-color', colour);
    }

    if (layer.type === 'line') {
      map.setPaintProperty(layer.id, 'line-color', colour);
    }

    if (layer.type === 'fill') {
      map.setPaintProperty(layer.id, 'fill-color', colour);
      map.setPaintProperty(layer.id, 'fill-outline-color', colour);
    }
  }
}

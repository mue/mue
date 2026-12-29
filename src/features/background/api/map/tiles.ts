import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

import { fetchJSON } from '@/lib/query';

import { MAP_ZOOM, type TilePlace } from '@/features/background/api/map/view';

const TILEJSON_URL = 'https://tiles.openfreemap.org/planet';

export async function loadTileTemplate(signal: AbortSignal) {
  const { tiles } = await fetchJSON<{ tiles?: string[] }>(TILEJSON_URL, { signal });
  const template = tiles?.[0];

  if (!template) {
    throw new Error('The map has no tiles');
  }

  return template;
}

export async function loadTile(template: string, { x, y }: TilePlace, signal: AbortSignal) {
  const url = template
    .replace('{z}', String(MAP_ZOOM))
    .replace('{x}', String(x))
    .replace('{y}', String(y));

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Request to ${url} failed with status ${response.status}`);
  }

  return new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer())));
}

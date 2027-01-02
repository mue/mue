import type { VectorTile, VectorTileFeature } from '@mapbox/vector-tile';

import { type Place, placeOf } from '@/features/background/api/map/labels';
import { TILE_SIZE, type TilePlace } from '@/features/background/api/map/view';

export type PlacedTile = TilePlace & { tile: VectorTile };

export type Scene = ReturnType<typeof buildScene>;

const POINT = 1;
const LINE = 2;
const POLYGON = 3;

const ROADS = {
  motorway: 'motorway',
  trunk: 'major',
  primary: 'major',
  secondary: 'major',
  tertiary: 'major',
  minor: 'minor',
  service: 'minor',
  track: 'minor',
} as const;

function* featuresOf(tile: VectorTile, name: string) {
  const layer = tile.layers[name];

  for (let index = 0; index < (layer?.length ?? 0); index += 1) {
    yield layer!.feature(index);
  }
}

function trace(path: Path2D, feature: VectorTileFeature, { left, top }: TilePlace) {
  const scale = TILE_SIZE / feature.extent;

  for (const points of feature.loadGeometry()) {
    points.forEach(({ x, y }, index) => {
      if (index === 0) {
        path.moveTo(left + x * scale, top + y * scale);
      } else {
        path.lineTo(left + x * scale, top + y * scale);
      }
    });

    if (feature.type === POLYGON) {
      path.closePath();
    }
  }
}

function boundaryOf({ properties }: VectorTileFeature) {
  const level = Number(properties.admin_level);

  if (properties.maritime === 1 || level < 2 || level > 6) {
    return null;
  }

  if (properties.disputed === 1) {
    return 'disputed';
  }

  return level === 2 ? 'country' : 'region';
}

function placesOf({ tile, left, top }: PlacedTile) {
  const places: Place[] = [];

  for (const feature of featuresOf(tile, 'place')) {
    const point = feature.loadGeometry()[0]?.[0];
    const { extent } = feature;

    const own =
      feature.type === POINT &&
      point &&
      point.x >= 0 &&
      point.x < extent &&
      point.y >= 0 &&
      point.y < extent;

    if (!own) {
      continue;
    }

    const scale = TILE_SIZE / extent;
    const place = placeOf(feature.properties, left + point.x * scale, top + point.y * scale);

    if (place) {
      places.push(place);
    }
  }

  return places;
}

export function buildScene(tiles: PlacedTile[]) {
  const areas = { green: new Path2D(), water: new Path2D(), airfields: new Path2D() };
  const lines = { waterways: new Path2D(), runways: new Path2D() };
  const roads = { motorway: new Path2D(), major: new Path2D(), minor: new Path2D() };
  const boundaries = { country: new Path2D(), region: new Path2D(), disputed: new Path2D() };

  for (const placed of tiles) {
    const { tile } = placed;

    for (const name of ['landcover', 'landuse', 'park']) {
      for (const feature of featuresOf(tile, name)) {
        if (feature.type === POLYGON) {
          trace(areas.green, feature, placed);
        }
      }
    }

    for (const feature of featuresOf(tile, 'water')) {
      if (feature.type === POLYGON && feature.properties.brunnel !== 'tunnel') {
        trace(areas.water, feature, placed);
      }
    }

    for (const feature of featuresOf(tile, 'waterway')) {
      if (feature.type === LINE && feature.properties.brunnel !== 'tunnel') {
        trace(lines.waterways, feature, placed);
      }
    }

    for (const feature of featuresOf(tile, 'aeroway')) {
      if (feature.type !== POINT) {
        trace(feature.type === POLYGON ? areas.airfields : lines.runways, feature, placed);
      }
    }

    for (const feature of featuresOf(tile, 'transportation')) {
      const road = ROADS[feature.properties.class as keyof typeof ROADS];

      if (road && feature.type === LINE) {
        trace(roads[road], feature, placed);
      }
    }

    for (const feature of featuresOf(tile, 'boundary')) {
      const boundary = boundaryOf(feature);

      if (boundary && feature.type === LINE) {
        trace(boundaries[boundary], feature, placed);
      }
    }
  }

  return { areas, lines, roads, boundaries, places: tiles.flatMap(placesOf) };
}

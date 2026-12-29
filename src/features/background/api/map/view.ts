export const TILE_SIZE = 512;
export const MAP_ZOOM = 9;

const MAX_LATITUDE = 85.0511;
const TILES_ACROSS = 2 ** MAP_ZOOM;

export type TilePlace = { x: number; y: number; left: number; top: number };

type View = { latitude: number; longitude: number; width: number; height: number };

export function projectPoint(latitude: number, longitude: number) {
  const clamped = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude));
  const radians = (clamped * Math.PI) / 180;

  const world = TILE_SIZE * TILES_ACROSS;

  return {
    x: ((longitude + 180) / 360) * world,
    y: ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * world,
  };
}

function covering(start: number, length: number) {
  const first = Math.floor(start / TILE_SIZE);
  const last = Math.ceil((start + length) / TILE_SIZE) - 1;

  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

export function tilesFor({ latitude, longitude, width, height }: View): TilePlace[] {
  const centre = projectPoint(latitude, longitude);

  const left = centre.x - width / 2;
  const top = centre.y - height / 2;

  const rows = covering(top, height).filter((row) => row >= 0 && row < TILES_ACROSS);

  return covering(left, width).flatMap((column) => {
    return rows.map((row) => ({
      x: ((column % TILES_ACROSS) + TILES_ACROSS) % TILES_ACROSS,
      y: row,
      left: column * TILE_SIZE - left,
      top: row * TILE_SIZE - top,
    }));
  });
}

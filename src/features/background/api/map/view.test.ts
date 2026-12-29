import { describe, expect, it } from 'vitest';

import { projectPoint, TILE_SIZE, tilesFor } from '@/features/background/api/map/view';

const view = { width: 320, height: 170 };

describe('projectPoint', () => {
  it('puts the meeting of the equator and Greenwich in the middle', () => {
    const middle = (TILE_SIZE * 2 ** 9) / 2;

    expect(projectPoint(0, 0)).toEqual({ x: middle, y: middle });
  });

  it('stops at the edge of the map near the poles', () => {
    expect(projectPoint(90, 0).y).toBeCloseTo(0, 0);
  });
});

describe('tilesFor', () => {
  it('covers the whole view around San Francisco', () => {
    const tiles = tilesFor({ ...view, latitude: 37.7749, longitude: -122.4194 });

    expect(tiles.map(({ x, y }) => `${x}/${y}`)).toEqual(['81/197', '81/198', '82/197', '82/198']);
    expect(Math.min(...tiles.map(({ left }) => left))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map(({ left }) => left + TILE_SIZE))).toBeGreaterThanOrEqual(320);
  });

  it('goes round the world at the date line', () => {
    const columns = tilesFor({ ...view, latitude: 0, longitude: 180 }).map(({ x }) => x);

    expect(new Set(columns)).toEqual(new Set([511, 0]));
  });

  it('asks for no rows beyond the poles', () => {
    const rows = tilesFor({ ...view, latitude: 89, longitude: 10 }).map(({ y }) => y);

    expect(Math.min(...rows)).toBe(0);
  });
});

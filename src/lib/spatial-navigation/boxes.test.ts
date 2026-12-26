import { describe, expect, it } from 'vitest';

import { nearestBox, type Box } from '@/lib/spatial-navigation/boxes';

const box = (left: number, top: number, width = 100, height = 40): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe('nearestBox', () => {
  const from = box(200, 200);

  it('picks the closest box in each direction', () => {
    const boxes = [box(200, 100), box(200, 300), box(50, 200), box(350, 200), box(200, 500)];

    expect(nearestBox(from, boxes, 'up')).toBe(0);
    expect(nearestBox(from, boxes, 'down')).toBe(1);
    expect(nearestBox(from, boxes, 'left')).toBe(2);
    expect(nearestBox(from, boxes, 'right')).toBe(3);
  });

  it('prefers the next row over a further one that lines up', () => {
    expect(nearestBox(from, [box(200, 500), box(500, 260)], 'down')).toBe(1);
  });

  it('only looks along the same line when asked', () => {
    expect(nearestBox(from, [box(400, 400)], 'right', true)).toBe(-1);
    expect(nearestBox(from, [box(400, 400)], 'right')).toBe(0);
  });

  it('finds nothing past the edge', () => {
    expect(nearestBox(from, [box(200, 100)], 'down')).toBe(-1);
  });
});

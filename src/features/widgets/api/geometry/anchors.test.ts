import { describe, expect, it } from 'vitest';

import {
  ANCHOR_NAMES,
  edgesOf,
  moveBy,
  nearestAnchor,
  pinTo,
  pinnedPoint,
  positionOf,
  roomFor,
  scaleRatio,
  type Rect,
} from '@/features/widgets/api/geometry/anchors';
import { overlaps } from '@/features/widgets/api/geometry/overlap';
import type { Position } from '@/features/widgets/settings';

const screen = { width: 1200, height: 900 };
const box = (x: number, y: number, width = 100, height = 50): Rect => ({ x, y, width, height });

const place = ({ anchor, x, y }: Position, { width, height }: Rect, on = screen) => {
  const [horizontal, vertical] = edgesOf(anchor);

  const start = (edge: string, value: number, length: number, total: number) => {
    return edge === 'start'
      ? value
      : edge === 'end'
        ? total - value - length
        : total / 2 + value - length / 2;
  };

  return {
    x: start(horizontal, x, width, on.width),
    y: start(vertical, y, height, on.height),
    width,
    height,
  };
};

describe('anchors', () => {
  it('pins a widget to the part of the screen it is in', () => {
    expect(nearestAnchor(box(10, 10), screen)).toBe('top-left');
    expect(nearestAnchor(box(550, 425), screen)).toBe('center');
    expect(nearestAnchor(box(1090, 840), screen)).toBe('bottom-right');
    expect(nearestAnchor(box(550, 10), screen)).toBe('top');
  });

  it('measures offsets inwards from the pinned edge', () => {
    expect(positionOf(box(1084, 834), screen)).toEqual({ anchor: 'bottom-right', x: 16, y: 16 });
    expect(positionOf(box(570, 425), screen)).toEqual({ anchor: 'center', x: 20, y: 0 });
  });

  it('keeps a widget where it is when only the anchor changes', () => {
    const rect = box(300, 200);

    for (const anchor of ANCHOR_NAMES) {
      expect(place(positionOf(rect, screen, anchor), rect)).toEqual(rect);
    }
  });

  it('keeps its distance from the pinned edge on a different screen', () => {
    const rect = box(1084, 834);

    expect(place(positionOf(rect, screen), rect, { width: 800, height: 600 })).toEqual(
      box(684, 534),
    );
  });

  it('nudges in screen directions whichever edge is pinned', () => {
    expect(moveBy({ anchor: 'bottom-right', x: 16, y: 16 }, 1, -10)).toEqual({
      anchor: 'bottom-right',
      x: 15,
      y: 26,
    });
  });
});

describe('scaling', () => {
  it('grows away from the pinned point', () => {
    const pinned = pinnedPoint(box(100, 100), 'top-left');

    expect(pinned).toEqual({ x: 100, y: 100 });
    expect(scaleRatio(pinned, { x: 200, y: 150 }, { x: 300, y: 200 })).toBe(2);
    expect(scaleRatio(pinned, { x: 200, y: 150 }, { x: 0, y: 0 })).toBe(0);
  });
});

describe('room for a group', () => {
  it('leaves margins, and a third of the width in a side column', () => {
    expect(roomFor(null, 1, screen)).toEqual({ width: 1168, height: 868 });
    expect(roomFor(null, 3, screen)).toEqual({ width: 368, height: 868 });
  });

  it('takes the offset from the pinned edge into account', () => {
    expect(roomFor({ anchor: 'bottom-right', x: 16, y: 76 }, 1, screen)).toEqual({
      width: 1184,
      height: 824,
    });

    expect(roomFor({ anchor: 'top', x: -100, y: 800 }, 1, screen)).toEqual({
      width: 1000,
      height: 450,
    });
  });
});

describe('pinning to an anchor', () => {
  const size = { width: 200, height: 100 };

  it('sits at the margin on every edge and in the middle otherwise', () => {
    expect(pinTo('top-left', size, screen, [])).toEqual({ anchor: 'top-left', x: 16, y: 16 });
    expect(pinTo('bottom', size, screen, [])).toEqual({ anchor: 'bottom', x: 0, y: 16 });
    expect(pinTo('center', size, screen, [])).toEqual({ anchor: 'center', x: 0, y: 0 });
  });

  it('stacks away from the edge past whatever is already there', () => {
    const obstacles = [box(900, 68, 280, 60), box(1000, 16, 184, 44)];
    const position = pinTo('top-right', size, screen, obstacles);

    expect(position).toEqual({ anchor: 'top-right', x: 16, y: 144 });

    expect(pinTo('bottom-left', size, screen, [box(16, 840, 300, 44)])).toEqual({
      anchor: 'bottom-left',
      x: 16,
      y: 76,
    });
  });

  it('goes back to the edge when there is no room left', () => {
    expect(pinTo('top', size, screen, [box(400, 0, 400, 890)])).toMatchObject({ y: 16 });
  });

  it('only counts rectangles that share space as overlapping', () => {
    expect(overlaps(box(0, 0), box(99, 49))).toBe(true);
    expect(overlaps(box(0, 0), box(100, 0))).toBe(false);
  });
});

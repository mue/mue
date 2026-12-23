import { describe, expect, it } from 'vitest';

import {
  ANCHOR_NAMES,
  columnIndex,
  edgesOf,
  keepOnScreen,
  moveBy,
  nearestAnchor,
  pinnedPoint,
  positionOf,
  scaleRatio,
  snapLines,
  snapRect,
  type Rect,
} from '@/features/widgets/api/geometry';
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

describe('snapping', () => {
  it('lines up with the screen centre and margins', () => {
    const lines = snapLines([], screen);

    expect(snapRect(box(553, 300), lines)).toEqual({
      rect: box(550, 300),
      guides: [{ axis: 'x', at: 600 }],
    });

    expect(snapRect(box(11, 21), lines).rect).toEqual(box(16, 16));
  });

  it('lines up with other widgets and picks the closest line', () => {
    const lines = snapLines([box(200, 200)], screen);

    expect(snapRect(box(204, 400), lines).rect.x).toBe(200);
    expect(snapRect(box(295, 400), lines).rect.x).toBe(300);
  });

  it('leaves widgets alone when nothing is close', () => {
    expect(snapRect(box(420, 120), snapLines([], screen))).toEqual({
      rect: box(420, 120),
      guides: [],
    });
  });

  it('keeps widgets on screen', () => {
    expect(keepOnScreen(box(-40, 890), screen)).toEqual(box(0, 850));
    expect(keepOnScreen(box(50, 0, 1400), screen).x).toBe(0);
  });
});

describe('the column', () => {
  const column = [box(550, 300), box(550, 400), box(550, 500)];

  it('finds the slot under a widget near the centre line', () => {
    expect(columnIndex(box(560, 290), column, screen, 60)).toBe(0);
    expect(columnIndex(box(560, 460), column, screen, 60)).toBe(2);
    expect(columnIndex(box(560, 540), column, screen, 60)).toBe(3);
  });

  it('lets go of widgets dragged away from it', () => {
    expect(columnIndex(box(620, 400), column, screen, 60)).toBeNull();
    expect(columnIndex(box(550, 100), column, screen, 60)).toBeNull();
  });

  it('takes a widget back when empty', () => {
    expect(columnIndex(box(550, 425), [], screen, 60)).toBe(0);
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

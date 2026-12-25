import { describe, expect, it } from 'vitest';

import {
  ANCHOR_NAMES,
  besideButtons,
  clearOfEdges,
  columnIndex,
  edgesOf,
  fitsTogether,
  keepApart,
  keepOnScreen,
  moveBy,
  nearestAnchor,
  nearestClear,
  overlaps,
  pillLift,
  type PinnedButton,
  pinTo,
  panelTop,
  placePanel,
  pinnedPoint,
  positionOf,
  pushAway,
  roomFor,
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

  it('measures the side columns from the screen margins', () => {
    expect(columnIndex(box(20, 425), [], screen, 16, 'left')).toBe(0);
    expect(columnIndex(box(1080, 425), [], screen, 16, 'right')).toBe(0);
    expect(columnIndex(box(60, 425), [], screen, 16, 'left')).toBeNull();
    expect(columnIndex(box(550, 425), [], screen, 16, 'right')).toBeNull();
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

describe('pushing', () => {
  it('moves a widget the shortest way out of the others', () => {
    expect(nearestClear(box(100, 130), [box(100, 100)], screen)).toEqual(box(100, 158));
    expect(nearestClear(box(100, 200), [box(100, 100)], screen)).toEqual(box(100, 200));
  });

  it('stays on screen', () => {
    expect(nearestClear(box(0, 0), [box(0, 10)], screen)).toEqual(box(0, 68));
  });

  it('pushes a chain of widgets along', () => {
    const others = [
      { id: 'a', rect: box(100, 140) },
      { id: 'b', rect: box(100, 195) },
      { id: 'far', rect: box(900, 700) },
    ];

    const { rect, pushed } = pushAway(box(100, 100), [], others, screen);

    expect(rect).toEqual(box(100, 100));

    expect(pushed).toEqual([
      { id: 'a', rect: box(100, 158) },
      { id: 'b', rect: box(100, 216) },
    ]);
  });

  it('goes around stacked widgets instead of pushing them', () => {
    expect(pushAway(box(500, 390), [box(500, 400, 200)], [], screen).rect).toEqual(box(500, 342));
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

describe('placing the settings card', () => {
  const card = { width: 300, height: 400 };
  const area = box(16, 16, 1168, 868);

  const boxOf = (rect: Rect, height: number, within = area) => {
    const spot = placePanel(rect, card, within);
    const shown = Math.min(height, spot.maxHeight);

    return box(spot.x, panelTop(spot, shown, within), spot.width, shown);
  };

  it('sits right of the widget, or left when there is no room', () => {
    expect(boxOf(box(550, 300), 400)).toEqual(box(666, 300, 300, 400));
    expect(boxOf(box(1000, 300), 400)).toEqual(box(684, 300, 300, 400));
  });

  it('moves up only as far as its own height needs', () => {
    expect(boxOf(box(16, 850), 400)).toMatchObject({ x: 132, y: 484 });
    expect(boxOf(box(16, 850), 200)).toMatchObject({ x: 132, y: 684 });
  });

  it('goes below or above a widget that leaves no room beside it', () => {
    expect(boxOf(box(200, 300, 900), 400)).toMatchObject({ y: 366, x: 500 });
    expect(boxOf(box(200, 700, 900), 400)).toMatchObject({ y: 284 });
  });

  it.each([80, 300, 620])('fits a phone without covering a widget at %i', (y) => {
    const phone = box(16, 16, 358, 768);
    const rect = box(40, y, 310, 120);

    for (const height of [150, 400]) {
      const panel = boxOf(rect, height, phone);

      expect(overlaps(panel, rect)).toBe(false);
      expect(panel.y).toBeGreaterThanOrEqual(16);
      expect(panel.y + panel.height).toBeLessThanOrEqual(784);
    }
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

describe('pillLift', () => {
  const rect = (y: number) => box(500, y, 43, 43);

  it('puts the pill above a button when there is room and below it otherwise', () => {
    expect(pillLift(rect(200), screen, null)).toBe(26);
    expect(pillLift(rect(16), screen, null)).toBe(-47);
  });

  it('takes the other side from a popup, or the gap when that does not fit', () => {
    expect(pillLift(rect(200), screen, 'bottom')).toBe(26);
    expect(pillLift(rect(16), screen, 'bottom')).toBe(-47);
    expect(pillLift(rect(500), screen, 'top')).toBe(-47);
    expect(pillLift(rect(screen.height - 59), screen, 'top')).toBe(26);
  });
});

describe('keeping clear of buttons', () => {
  const photo = { anchor: 'bottom-left', x: 16, y: 16 } as const;

  const buttons = [
    { position: { anchor: 'top-right', x: 16, y: 16 }, size: 43.2 },
    { position: { anchor: 'top-right', x: 67, y: 16 }, size: 43.2 },
  ] as const satisfies PinnedButton[];

  it('limits the width when it shares a row with them', () => {
    const style = besideButtons({ anchor: 'top-left', x: 16, y: 16 }, photo, buttons);

    expect(style['--beside']).toContain('100vw - 134px');
    expect(besideButtons({ anchor: 'top-left', x: 16, y: 16 }, photo, [])).toEqual({});
  });

  it.each([
    { anchor: 'top', x: 0, y: 16 },
    { anchor: 'bottom-right', x: 16, y: 16 },
    { anchor: 'top-right', x: 16, y: 80 },
  ] as const)('leaves $anchor at $y alone', (position) => {
    expect(besideButtons(position, photo, buttons)).toEqual({});
  });

  it('leaves room for buttons and photo information on the same edge', () => {
    expect(clearOfEdges({ anchor: 'top-left', x: 16, y: 16 }, photo, buttons)).toEqual({
      top: 'max(16px, var(--control-room))',
      '--room': '75px',
    });

    expect(clearOfEdges({ anchor: 'bottom-right', x: 16, y: 20 }, photo, buttons)).toEqual({
      bottom: 'max(20px, var(--control-room))',
      '--room': '104px',
    });
  });

  it('ignores buttons further from the edge', () => {
    const lower = [{ position: { anchor: 'top-right', x: 16, y: 200 }, size: 43.2 } as const];

    expect(clearOfEdges({ anchor: 'top-left', x: 16, y: 16 }, photo, lower)).toMatchObject({
      '--room': '0px',
    });
  });

  it('ignores widgets pinned to the middle', () => {
    expect(clearOfEdges({ anchor: 'left', x: 16, y: 0 }, photo, buttons)).toEqual({});
  });
});

describe('keepApart', () => {
  const box = (id: string, anchor: Position['anchor'], x: number, y = 400) => {
    return { id, anchor, rect: { x, y, width: 200, height: 100 } };
  };

  it('leaves widgets that are clear of each other alone', () => {
    expect(keepApart([box('time', 'center', 500)], [box('a', 'left', 20)], screen)).toEqual([]);
  });

  it('moves a pinned widget off the widgets in the middle', () => {
    const middle = box('time', 'center', 150);
    const [moved] = keepApart([middle], [box('a', 'left', 20)], screen);

    expect(moved?.id).toBe('a');
    expect(overlaps(moved!.rect, middle.rect)).toBe(false);
  });

  it('keeps widgets with the same anchor where someone put them', () => {
    expect(keepApart([], [box('a', 'left', 20), box('b', 'left', 60)], screen)).toEqual([]);
  });
});

describe('fitsTogether', () => {
  const at = (anchor: Position['anchor'], x: number) => {
    return { id: anchor, anchor, rect: { x, y: 400, width: 200, height: 100 } };
  };

  it('is true when nothing covers anything else', () => {
    expect(fitsTogether([at('left', 0), at('center', 500)], screen)).toBe(true);
  });

  it('is false when widgets cover each other or leave the screen', () => {
    expect(fitsTogether([at('left', 400), at('center', 500)], screen)).toBe(false);
    expect(fitsTogether([at('right', 1100)], screen)).toBe(false);
  });
});

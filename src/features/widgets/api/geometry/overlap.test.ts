import { describe, expect, it } from 'vitest';

import { type Rect } from '@/features/widgets/api/geometry/anchors';
import {
  fitsTogether,
  keepApart,
  nearestClear,
  overlaps,
  pushAway,
} from '@/features/widgets/api/geometry/overlap';
import type { Position } from '@/features/widgets/settings';

const screen = { width: 1200, height: 900 };
const box = (x: number, y: number, width = 100, height = 50): Rect => ({ x, y, width, height });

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

import { describe, expect, it } from 'vitest';

import { keepOnScreen, type Rect } from '@/features/widgets/api/geometry/anchors';
import { columnIndex, snapLines, snapRect } from '@/features/widgets/api/geometry/snapping';

const screen = { width: 1200, height: 900 };
const box = (x: number, y: number, width = 100, height = 50): Rect => ({ x, y, width, height });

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

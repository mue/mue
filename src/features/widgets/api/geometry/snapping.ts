import {
  middleX,
  middleY,
  type Rect,
  SCREEN_MARGIN,
  type Size,
} from '@/features/widgets/api/geometry/anchors';
import { type Column } from '@/features/widgets/settings';

export type Guide = { axis: 'x' | 'y'; at: number };

const SNAP_DISTANCE = 8;

const COLUMN_REACH = 48;

export function snapLines(others: Rect[], screen: Size) {
  const lines = (start: 'x' | 'y', length: 'width' | 'height') => [
    screen[length] / 2,
    SCREEN_MARGIN,
    screen[length] - SCREEN_MARGIN,
    ...others.flatMap((rect) => [
      rect[start],
      rect[start] + rect[length] / 2,
      rect[start] + rect[length],
    ]),
  ];

  return { x: lines('x', 'width'), y: lines('y', 'height') };
}

export function snapEdges(edges: number[], lines: number[]) {
  let best: { shift: number; at: number } | null = null;

  for (const at of lines) {
    for (const edge of edges) {
      const shift = at - edge;

      if (Math.abs(shift) <= SNAP_DISTANCE && (!best || Math.abs(shift) < Math.abs(best.shift))) {
        best = { shift, at };
      }
    }
  }

  return best;
}

export function snapRect(rect: Rect, lines: ReturnType<typeof snapLines>) {
  const x = snapEdges([rect.x, middleX(rect), rect.x + rect.width], lines.x);
  const y = snapEdges([rect.y, middleY(rect), rect.y + rect.height], lines.y);

  const guides: Guide[] = [
    ...(x ? [{ axis: 'x' as const, at: x.at }] : []),
    ...(y ? [{ axis: 'y' as const, at: y.at }] : []),
  ];

  return { rect: { ...rect, x: rect.x + (x?.shift ?? 0), y: rect.y + (y?.shift ?? 0) }, guides };
}

export function alignToColumn(rect: Rect, side: Column, screen: Size) {
  const { x, at } = {
    left: { x: SCREEN_MARGIN, at: SCREEN_MARGIN },
    center: { x: (screen.width - rect.width) / 2, at: screen.width / 2 },
    right: { x: screen.width - SCREEN_MARGIN - rect.width, at: screen.width - SCREEN_MARGIN },
  }[side];

  return { rect: { ...rect, x }, guides: [{ axis: 'x' as const, at }] };
}

function distanceFromColumn(rect: Rect, side: Column, screen: Size) {
  return Math.abs(
    {
      left: rect.x - SCREEN_MARGIN,
      center: middleX(rect) - screen.width / 2,
      right: screen.width - SCREEN_MARGIN - rect.x - rect.width,
    }[side],
  );
}

export function columnIndex(
  rect: Rect,
  column: Rect[],
  screen: Size,
  reach: number,
  side: Column = 'center',
) {
  const top = Math.min(screen.height / 2, ...column.map((item) => item.y));
  const bottom = Math.max(screen.height / 2, ...column.map((item) => item.y + item.height));
  const y = middleY(rect);

  if (
    distanceFromColumn(rect, side, screen) > reach ||
    y < top - COLUMN_REACH ||
    y > bottom + COLUMN_REACH
  ) {
    return null;
  }

  return column.filter((item) => middleY(item) < y).length;
}

import { type Rect, type Size, middleX, middleY } from '@/features/widgets/api/geometry/anchors';
import { type Anchor } from '@/features/widgets/settings';

export const overlaps = (a: Rect, b: Rect) => {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
};

export const PUSH_GAP = 8;

export function nearestClear(rect: Rect, obstacles: Rect[], screen: Size): Rect {
  if (!obstacles.some((other) => overlaps(rect, other))) {
    return rect;
  }

  const { width, height } = rect;
  const distance = ({ x, y }: Rect) => Math.hypot(x - rect.x, y - rect.y);

  const xs = [
    rect.x,
    ...obstacles.flatMap((other) => [other.x - width - PUSH_GAP, other.x + other.width + PUSH_GAP]),
  ].filter((x) => x >= 0 && x + width <= screen.width);

  const ys = [
    rect.y,
    ...obstacles.flatMap((other) => [
      other.y - height - PUSH_GAP,
      other.y + other.height + PUSH_GAP,
    ]),
  ].filter((y) => y >= 0 && y + height <= screen.height);

  return (
    xs
      .flatMap((x) => ys.map((y) => ({ x, y, width, height })))
      .toSorted((a, b) => distance(a) - distance(b))
      .find((spot) => !obstacles.some((other) => overlaps(spot, other))) ?? rect
  );
}

export type Pushed = { id: string; rect: Rect };

export function pushAway(mover: Rect | null, fixed: Rect[], others: Pushed[], screen: Size) {
  const rect = mover && nearestClear(mover, fixed, screen);
  const placed = rect ? [...fixed, rect] : [...fixed];
  const pushed: Pushed[] = [];

  const distance = (other: Rect) => {
    return rect ? Math.hypot(middleX(other) - middleX(rect), middleY(other) - middleY(rect)) : 0;
  };

  for (const other of others.toSorted((a, b) => distance(a.rect) - distance(b.rect))) {
    const next = nearestClear(other.rect, placed, screen);

    placed.push(next);

    if (next !== other.rect) {
      pushed.push({ id: other.id, rect: next });
    }
  }

  return { rect, pushed };
}

export type Pinned = Pushed & { anchor: Anchor };

export function keepApart(fixed: Pinned[], free: Pinned[], screen: Size) {
  const placed = [...fixed];
  const moved: Pushed[] = [];

  for (const widget of free) {
    const covers = (other: Pinned) => {
      return other.anchor !== widget.anchor && overlaps(other.rect, widget.rect);
    };

    const obstacles = placed.map(({ rect }) => rect);
    const rect = placed.some(covers) ? nearestClear(widget.rect, obstacles, screen) : widget.rect;

    placed.push({ ...widget, rect });

    if (rect !== widget.rect) {
      moved.push({ id: widget.id, rect });
    }
  }

  return moved;
}

export function fitsTogether(widgets: Pinned[], screen: Size) {
  const inside = ({ x, y, width, height }: Rect) => {
    return x >= -1 && y >= -1 && x + width <= screen.width + 1 && y + height <= screen.height + 1;
  };

  return widgets.every((widget, index) => {
    const covered = widgets.slice(index + 1).some((other) => {
      return other.anchor !== widget.anchor && overlaps(widget.rect, other.rect);
    });

    return inside(widget.rect) && !covered;
  });
}

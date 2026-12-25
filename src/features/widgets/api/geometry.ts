import type { Anchor, Column, Position } from '@/features/widgets/settings';

export type Rect = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
export type Guide = { axis: 'x' | 'y'; at: number };

type Edge = 'start' | 'middle' | 'end';

export const SNAP_DISTANCE = 8;
export const SCREEN_MARGIN = 16;
const COLUMN_REACH = 48;

const FACTOR = { start: 0, middle: 0.5, end: 1 } as const;

const ANCHORS: Record<Anchor, [Edge, Edge]> = {
  'top-left': ['start', 'start'],
  top: ['middle', 'start'],
  'top-right': ['end', 'start'],
  left: ['start', 'middle'],
  center: ['middle', 'middle'],
  right: ['end', 'middle'],
  'bottom-left': ['start', 'end'],
  bottom: ['middle', 'end'],
  'bottom-right': ['end', 'end'],
};

export const ANCHOR_NAMES = Object.keys(ANCHORS) as Anchor[];

export const edgesOf = (anchor: Anchor) => ANCHORS[anchor];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const middleX = (rect: Rect) => rect.x + rect.width / 2;
export const middleY = (rect: Rect) => rect.y + rect.height / 2;

export function nearestAnchor(rect: Rect, screen: Size): Anchor {
  const third = (value: number, length: number): Edge => {
    return value < length / 3 ? 'start' : value > (length * 2) / 3 ? 'end' : 'middle';
  };

  const x = third(middleX(rect), screen.width);
  const y = third(middleY(rect), screen.height);

  return ANCHOR_NAMES.find((name) => ANCHORS[name][0] === x && ANCHORS[name][1] === y)!;
}

function offset(edge: Edge, start: number, length: number, total: number) {
  if (edge === 'end') {
    return Math.round(total - start - length);
  }

  return Math.round(start + length * FACTOR[edge] - total * FACTOR[edge]);
}

export function positionOf(
  rect: Rect,
  screen: Size,
  anchor: Anchor = nearestAnchor(rect, screen),
): Position {
  const [x, y] = ANCHORS[anchor];

  return {
    anchor,
    x: offset(x, rect.x, rect.width, screen.width),
    y: offset(y, rect.y, rect.height, screen.height),
  };
}

export const overlaps = (a: Rect, b: Rect) => {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
};

const PUSH_GAP = 8;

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

export function pinTo(anchor: Anchor, size: Size, screen: Size, obstacles: Rect[]): Position {
  const [horizontal, vertical] = ANCHORS[anchor];
  const { width, height } = size;

  const x = horizontal === 'middle' ? 0 : SCREEN_MARGIN;

  if (vertical === 'middle') {
    return { anchor, x, y: 0 };
  }

  const left = {
    start: x,
    middle: (screen.width - width) / 2,
    end: screen.width - width - x,
  }[horizontal];

  const topAt = (y: number) => (vertical === 'start' ? y : screen.height - height - y);
  const fromEdge = (rect: Rect) => {
    return vertical === 'start' ? rect.y + rect.height : screen.height - rect.y;
  };

  const y = obstacles
    .toSorted((a, b) => fromEdge(a) - fromEdge(b))
    .reduce((current, rect) => {
      return overlaps({ x: left, y: topAt(current), width, height }, rect)
        ? Math.round(fromEdge(rect)) + SCREEN_MARGIN
        : current;
    }, SCREEN_MARGIN);

  return { anchor, x, y: y + height > screen.height - SCREEN_MARGIN ? SCREEN_MARGIN : y };
}

export type PanelSpot = {
  side: 'left' | 'right' | 'above' | 'below';
  x: number;
  edge: number;
  width: number;
  maxHeight: number;
};

const LEAST_PANEL_HEIGHT = 160;

export function placePanel(rect: Rect, size: Size, area: Rect): PanelSpot {
  const width = Math.min(size.width, area.width);
  const right = rect.x + rect.width + SCREEN_MARGIN;
  const left = rect.x - SCREEN_MARGIN - width;
  const bottom = area.y + area.height;

  const beside = { edge: rect.y, width, maxHeight: Math.min(size.height, area.height) };

  if (right + width <= area.x + area.width) {
    return { ...beside, side: 'right', x: Math.round(right) };
  }

  if (left >= area.x) {
    return { ...beside, side: 'left', x: Math.round(left) };
  }

  const below = bottom - (rect.y + rect.height + SCREEN_MARGIN);
  const above = rect.y - SCREEN_MARGIN - area.y;
  const under = below >= Math.min(size.height, above);
  const room = Math.max(under ? below : above, Math.min(LEAST_PANEL_HEIGHT, area.height));

  return {
    side: under ? 'below' : 'above',
    x: Math.round(clamp(middleX(rect) - width / 2, area.x, area.x + area.width - width)),
    edge: under ? bottom - Math.max(below, room) : area.y + Math.max(above, room),
    width,
    maxHeight: Math.round(Math.min(size.height, room)),
  };
}

export function panelTop({ side, edge }: PanelSpot, height: number, area: Rect) {
  if (side === 'below') {
    return Math.round(edge);
  }

  if (side === 'above') {
    return Math.round(edge - height);
  }

  return Math.round(clamp(edge, area.y, Math.max(area.y, area.y + area.height - height)));
}

export function roomFor(position: Position | null, columns: number, screen: Size): Size {
  if (!position) {
    return {
      width: screen.width / columns - SCREEN_MARGIN * 2,
      height: screen.height - SCREEN_MARGIN * 2,
    };
  }

  const [horizontal, vertical] = ANCHORS[position.anchor];

  const room = (edge: Edge, value: number, total: number) => {
    return Math.max(total / 2, total - (edge === 'middle' ? Math.abs(value) * 2 : value));
  };

  return {
    width: room(horizontal, position.x, screen.width),
    height: room(vertical, position.y, screen.height),
  };
}

export function placementStyle({ anchor, x, y }: Position) {
  const [horizontal, vertical] = ANCHORS[anchor];

  const inset = (edge: Edge, value: number, start: string, end: string) => {
    return edge === 'end'
      ? { [end]: value }
      : { [start]: edge === 'middle' ? `calc(50% + ${value}px)` : value };
  };

  return {
    ...inset(horizontal, x, 'left', 'right'),
    ...inset(vertical, y, 'top', 'bottom'),
    '--shift-x': horizontal === 'middle' ? '-50%' : '0px',
    '--shift-y': vertical === 'middle' ? '-50%' : '0px',
  };
}

const BUTTON_PADDING = 24;
const BUTTON_ICON = 19.2;
export const BUTTON_GAP = 8;

export const buttonSize = (zoom: number) => BUTTON_PADDING + BUTTON_ICON * (zoom / 100);

export function placeInRow(ids: string[], start: Position, zoom = 100) {
  const [side] = ANCHORS[start.anchor];
  const step = buttonSize(zoom) + BUTTON_GAP;
  const last = ids.length - 1;

  return Object.fromEntries(
    ids.map((id, index) => {
      const place = { start: index, middle: index - last / 2, end: last - index }[side];

      return [id, { ...start, x: Math.round(start.x + place * step) }];
    }),
  ) as Record<string, Position>;
}

const PILL_HEIGHT = 22;
const PILL_GAP = 4;

export const PILL_ROOM = PILL_HEIGHT + PILL_GAP * 2;

export const roomForPill = ({ y, height }: Pick<Rect, 'y' | 'height'>, screen: Size) => ({
  above: y >= PILL_ROOM,
  below: y + height + PILL_ROOM <= screen.height,
});

export function pillLift(rect: Rect, screen: Size, popup: 'top' | 'bottom' | null) {
  const room = roomForPill(rect, screen);
  const above = popup === 'top' ? !room.below : room.above;

  return above ? PILL_HEIGHT + PILL_GAP : -(rect.height + PILL_GAP);
}

export type PinnedButton = { position: Position; size: number };

export function freeSlot(start: Position, size: number, taken: PinnedButton[]): Position {
  const covered = taken.some(({ position, size: other }) => {
    const reach = Math.max(size, other);

    return (
      position.anchor === start.anchor &&
      Math.abs(position.x - start.x) < reach &&
      Math.abs(position.y - start.y) < reach
    );
  });

  return covered
    ? freeSlot({ ...start, x: Math.round(start.x + size + BUTTON_GAP) }, size, taken)
    : start;
}

const PHOTO_HEIGHT = 72;

const sharesRow = (y: number, button: PinnedButton) => button.position.y < y + button.size;

export function clearOfEdges({ anchor, y }: Position, photo: Position, buttons: PinnedButton[]) {
  const edge = ANCHORS[anchor][1];

  if (edge === 'middle') {
    return {};
  }

  const rooms = buttons
    .filter((button) => ANCHORS[button.position.anchor][1] === edge && sharesRow(y, button))
    .map(({ position, size }) => position.y + size + SCREEN_MARGIN);

  if (ANCHORS[photo.anchor][1] === edge) {
    rooms.push(photo.y + PHOTO_HEIGHT + SCREEN_MARGIN);
  }

  return {
    [edge === 'start' ? 'top' : 'bottom']: `max(${y}px, var(--control-room))`,
    '--room': `${Math.round(Math.max(0, ...rooms))}px`,
  };
}

const MIN_BESIDE_BUTTONS = 104;

export function besideButtons({ anchor, x, y }: Position, photo: Position, all: PinnedButton[]) {
  const [horizontal, vertical] = ANCHORS[anchor];

  if (horizontal === 'middle' || vertical === 'middle' || vertical === ANCHORS[photo.anchor][1]) {
    return {};
  }

  const buttons = all.filter((button) => {
    const [side, edge] = ANCHORS[button.position.anchor];

    return edge === vertical && side !== 'middle' && side !== horizontal && sharesRow(y, button);
  });

  if (!buttons.length) {
    return {};
  }

  const taken = Math.max(...buttons.map(({ position, size }) => position.x + size));

  const below = Math.max(...buttons.map(({ position, size }) => position.y + size + SCREEN_MARGIN));

  const beside = `(100vw - ${Math.round(x + taken + PUSH_GAP)}px)`;
  const whenTooNarrow = `(${MIN_BESIDE_BUTTONS}px - ${beside}) * 9999`;

  return {
    '--room': `clamp(0px, ${whenTooNarrow}, ${Math.round(below)}px)`,
    '--beside': `max(${beside}, min(${whenTooNarrow}, 100vw - ${SCREEN_MARGIN * 2}px))`,
  };
}

export function moveBy(position: Position, x: number, y: number): Position {
  const [horizontal, vertical] = ANCHORS[position.anchor];

  return {
    ...position,
    x: position.x + (horizontal === 'end' ? -x : x),
    y: position.y + (vertical === 'end' ? -y : y),
  };
}

export function keepOnScreen(rect: Rect, screen: Size): Rect {
  return {
    ...rect,
    x: clamp(rect.x, 0, Math.max(0, screen.width - rect.width)),
    y: clamp(rect.y, 0, Math.max(0, screen.height - rect.height)),
  };
}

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

export function pinnedPoint(rect: Rect, anchor: Anchor) {
  const [x, y] = ANCHORS[anchor];

  return { x: rect.x + rect.width * FACTOR[x], y: rect.y + rect.height * FACTOR[y] };
}

type Point = { x: number; y: number };

export function scaleRatio(pinned: Point, start: Point, pointer: Point) {
  const x = start.x - pinned.x;
  const y = start.y - pinned.y;
  const length = x * x + y * y;

  return length
    ? Math.max(0, ((pointer.x - pinned.x) * x + (pointer.y - pinned.y) * y) / length)
    : 1;
}

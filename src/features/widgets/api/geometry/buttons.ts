import {
  type Rect,
  type Size,
  SCREEN_MARGIN,
  ANCHORS,
} from '@/features/widgets/api/geometry/anchors';
import { PUSH_GAP } from '@/features/widgets/api/geometry/overlap';
import { type Position } from '@/features/widgets/settings';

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

export type Direction = 'up' | 'down' | 'left' | 'right';
export type Box = { left: number; top: number; right: number; bottom: number };

const SIDEWAYS_COST = 0.3;

export const isVertical = (direction: Direction) => direction === 'up' || direction === 'down';

function towards(box: Box, direction: Direction) {
  const { left, top, right, bottom } = box;

  return {
    down: { near: top, far: bottom, start: left, end: right },
    up: { near: -bottom, far: -top, start: left, end: right },
    right: { near: left, far: right, start: top, end: bottom },
    left: { near: -right, far: -left, start: top, end: bottom },
  }[direction];
}

export function nearestBox(from: Box, boxes: Box[], direction: Direction, inLine = false) {
  const origin = towards(from, direction);
  const middle = (origin.near + origin.far) / 2;

  let best = -1;
  let bestCost = Infinity;

  boxes.forEach((box, index) => {
    const target = towards(box, direction);
    const sideways = Math.max(0, target.start - origin.end, origin.start - target.end);

    if (target.near < middle || target.far <= origin.far || (inLine && sideways > 0)) {
      return;
    }

    const cost = Math.max(0, target.near - origin.far) + sideways * SIDEWAYS_COST;

    if (cost < bestCost) {
      best = index;
      bestCost = cost;
    }
  });

  return best;
}

export function edgeBox(area: Box, along: Box, side: Direction): Box {
  if (isVertical(side)) {
    const y = side === 'up' ? area.top : area.bottom;

    return { left: along.left, right: along.right, top: y, bottom: y };
  }

  const x = side === 'left' ? area.left : area.right;

  return { left: x, right: x, top: along.top, bottom: along.bottom };
}

export function contains(area: Box, box: Box) {
  const x = (box.left + box.right) / 2;
  const y = (box.top + box.bottom) / 2;

  return x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;
}

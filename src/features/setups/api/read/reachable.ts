import { edgesOf } from '@/features/widgets/api/geometry/anchors';
import { buttonSize } from '@/features/widgets/api/geometry/buttons';
import type { Position } from '@/features/widgets/settings';

function within(edge: 'start' | 'middle' | 'end', offset: number, room: number) {
  const [least, most] = edge === 'middle' ? [-room / 2, room / 2] : [0, room];

  return Math.round(Math.min(most, Math.max(least, offset)));
}

export function keepOnScreen({ anchor, x, y }: Position, zoom: number): Position {
  const [horizontal, vertical] = edgesOf(anchor);
  const size = buttonSize(zoom);

  return {
    anchor,
    x: within(horizontal, x, Math.max(0, window.innerWidth - size)),
    y: within(vertical, y, Math.max(0, window.innerHeight - size)),
  };
}

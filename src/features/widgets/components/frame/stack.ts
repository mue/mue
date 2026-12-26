import { edgesOf } from '@/features/widgets/api/geometry/anchors';
import type { WidgetItem } from '@/features/widgets/settings';

const ROWS = { start: 1, middle: 2, end: 3 };

export function staysPinned({ type, position }: WidgetItem, asButton: boolean) {
  const atEdge = position !== null && edgesOf(position.anchor)[1] !== 'middle';

  return atEdge && (asButton || type === 'search');
}

export function stackOrder({ position }: WidgetItem) {
  return position ? ROWS[edgesOf(position.anchor)[1]] : 0;
}

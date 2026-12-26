import type { KeyboardEvent } from 'react';

import { moveBy } from '@/features/widgets/api/geometry/anchors';
import { moveToColumn, placeAll } from '@/features/widgets/api/items/change';
import { COLUMNS, columnOf, inColumn, isSide } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { leavePair } from '@/features/widgets/editor/moving/leave-pair';
import { settle } from '@/features/widgets/editor/moving/push';
import type { Movable } from '@/features/widgets/editor/moving/use-move';
import { useWidgetActions } from '@/features/widgets/hooks';
import type { Position } from '@/features/widgets/settings';

const DIRECTIONS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export type EditorItem = Movable & { name: string; position: Position | null };

export function useNudge(onOpen: () => void) {
  const shown = useShownWidgets();
  const { remove } = useWidgetActions();

  const nudge = (event: KeyboardEvent<HTMLElement>, { id, item, position }: EditorItem) => {
    const box = event.currentTarget;

    if (item && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      remove(id);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
      return;
    }

    const step = event.shiftKey ? 10 : 1;
    const direction = DIRECTIONS[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();

    const [x, y] = direction;

    const start = position ?? leavePair(id);

    if (start) {
      placeAll({ [id]: moveBy(start, x * step, y * step) });
      settle(id);
      return;
    }

    if (!item) {
      return;
    }

    const column = columnOf(item);
    const across = isSide(column) && x !== 0;
    const target = across ? COLUMNS[COLUMNS.indexOf(column) + x] : column;
    const index = across ? Infinity : inColumn(shown, column).indexOf(item) + (y || x);

    if (target && index >= 0) {
      moveToColumn(id, index, target);
      settle(id);
      requestAnimationFrame(() => box.focus());
    }
  };

  return nudge;
}

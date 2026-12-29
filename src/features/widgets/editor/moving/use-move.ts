import { useState, type PointerEvent } from 'react';

import { getSetting } from '@/lib/settings';
import { zoomOf } from '@/utils/page/zoom-of';

import {
  keepOnScreen,
  positionOf,
  SCREEN_MARGIN,
  type Rect,
  type Size,
} from '@/features/widgets/api/geometry/anchors';
import {
  alignToColumn,
  columnIndex,
  snapLines,
  snapRect,
  type Guide,
} from '@/features/widgets/api/geometry/snapping';
import { moveToColumn, placeAll } from '@/features/widgets/api/items/change';
import { COLUMNS, columnOf, inColumn } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { isPair } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { leavePair } from '@/features/widgets/editor/moving/leave-pair';
import { settle, startPush } from '@/features/widgets/editor/moving/push';
import { trackPointer } from '@/features/widgets/editor/moving/track-pointer';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import type { Column, WidgetItem } from '@/features/widgets/settings';

export type Slot = { column: string; index: number; line: Rect };
export type Movable = { id: string; item?: WidgetItem };
export type Drag = { id: string; rect: Rect; guides: Guide[]; slot: Slot | null };

const COLUMN_GAP = 10;
const LEAVE_COLUMN = 60;
const JOIN_COLUMN = 16;

const LINE = { width: 240, height: 4 };

const contains = ({ x, y, width, height }: Rect, point: { x: number; y: number }) => {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
};

const columnLine = (side: Column, y: number, screen: Size): Rect => {
  const x = {
    left: SCREEN_MARGIN,
    center: (screen.width - LINE.width) / 2,
    right: screen.width - SCREEN_MARGIN - LINE.width,
  }[side];

  return { x, y: y - LINE.height / 2, ...LINE };
};

function groupSlot(id: string, area: Rect, members: Rect[], point: { x: number; y: number }): Slot {
  const row = getSetting('group.direction', id) === 'row';
  const [start, length] = row ? (['x', 'width'] as const) : (['y', 'height'] as const);

  const index = members.filter((rect) => rect[start] + rect[length] / 2 < point[start]).length;
  const next = members[index];
  const last = members.at(-1);

  const at = next
    ? next[start] - COLUMN_GAP
    : last
      ? last[start] + last[length] + COLUMN_GAP
      : area[start] + area[length] / 2;

  const line = row
    ? { x: at - 2, y: area.y + 8, width: 4, height: area.height - 16 }
    : { x: area.x + 8, y: at - 2, width: area.width - 16, height: 4 };

  return { column: id, index, line };
}

type Options = {
  onStart?: (id: string) => void;
  onClick: (id: string) => void;
  onDrop?: (rect: Rect) => void;
};

export const rectsOf = (items: WidgetItem[], except: string) => {
  return items.flatMap((item) => {
    const rect = item.id === except ? null : measureWidget(item.id);

    return rect ? [rect] : [];
  });
};

export function useMove({ onStart, onClick, onDrop }: Options) {
  const shown = useShownWidgets();

  const [drag, setDrag] = useState<Drag | null>(null);

  const startMove = (event: PointerEvent<HTMLElement>, { id, item }: Movable) => {
    const element = widgetElement(id);
    const start = measureWidget(id);

    if (event.button !== 0 || !element || !start) {
      return;
    }

    const screen = screenSize();
    const lines = snapLines(rectsOf(shown, id), screen);
    const joinsGroups = item !== undefined && item.type !== 'group';
    const push = startPush(id, joinsGroups);

    const columns = COLUMNS.map((side) => ({
      side,
      rects: rectsOf(inColumn(shown, side), id),
      reach: item && !item.position && columnOf(item) === side ? LEAVE_COLUMN : JOIN_COLUMN,
    }));

    const groups = shown.flatMap((group) => {
      const joinable = group.type === 'group' && !isPair(getSetting('widgets.items'), group);
      const area = joinsGroups && joinable ? measureWidget(group.id) : null;

      return area ? [{ id: group.id, area, members: rectsOf(inColumn(shown, group.id), id) }] : [];
    });

    const slotFor = (rect: Rect, point: { x: number; y: number }): Slot | null => {
      const group = groups.find(({ area }) => contains(area, point));

      if (group) {
        return groupSlot(group.id, group.area, group.members, point);
      }

      if (!item) {
        return null;
      }

      for (const { side, rects: column, reach } of columns) {
        const index = columnIndex(rect, column, screen, reach, side);

        if (index === null) {
          continue;
        }

        const next = column[index];
        const last = column.at(-1);

        const line = next
          ? next.y - COLUMN_GAP
          : last
            ? last.y + last.height + COLUMN_GAP
            : screen.height / 2;

        return { column: side, index, line: columnLine(side, line, screen) };
      }

      return null;
    };

    let result: Drag | null = null;
    let free = false;
    const scale = zoomOf(element);

    trackPointer(
      event,
      (move) => {
        if (!result) {
          onStart?.(id);
        }

        const moved = keepOnScreen({ ...start, x: start.x + move.x, y: start.y + move.y }, screen);
        const point = { x: event.clientX + move.x, y: event.clientY + move.y };
        const slot = move.free ? null : slotFor(moved, point);

        if (move.free || slot) {
          const side = COLUMNS.find((column) => column === slot?.column);
          const aligned = side ? alignToColumn(moved, side, screen) : { rect: moved, guides: [] };

          push.clear();
          result = { id, ...aligned, slot };
        } else {
          const snapped = snapRect(moved, lines);
          const rect = push.preview(snapped.rect) ?? snapped.rect;

          result = { id, rect, guides: rect === snapped.rect ? snapped.guides : [], slot };
        }

        free = move.free;

        element.style.setProperty('--drag-x', `${(result.rect.x - start.x) / scale}px`);
        element.style.setProperty('--drag-y', `${(result.rect.y - start.y) / scale}px`);
        setDrag(result);
      },
      (finished) => {
        element.style.removeProperty('--drag-x');
        element.style.removeProperty('--drag-y');
        setDrag(null);

        if (!result || !finished) {
          push.end(false);

          if (!result) {
            onClick(id);
          }

          return;
        }

        const { slot, rect } = result;

        onDrop?.(rect);

        widgetUndo.run(() => {
          leavePair(id);
          push.end(true);

          if (slot) {
            moveToColumn(id, slot.index, slot.column);
          } else {
            placeAll({ [id]: positionOf(rect, screen) });
          }
        });

        if (!free) {
          settle(id);
        }
      },
    );
  };

  return { drag, startMove };
}

import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import {
  columnIndex,
  edgesOf,
  keepOnScreen,
  moveBy,
  pinnedPoint,
  positionOf,
  scaleRatio,
  snapEdges,
  snapLines,
  snapRect,
  type Guide,
  type Rect,
} from '@/features/widgets/api/geometry';
import {
  moveToColumn,
  setWidgetZoom,
  updateWidget,
  useShownWidgets,
  widgetZoom,
} from '@/features/widgets/api/items';
import {
  measureWidget,
  screenSize,
  useWidgetRects,
  widgetElement,
} from '@/features/widgets/editor/measure';
import { EditorPanel } from '@/features/widgets/editor/panel';
import { editorPath } from '@/features/widgets/editor/route';
import { MIN_HEIGHT, MIN_WIDTH } from '@/features/widgets/editor/size-limits';
import { trackPointer } from '@/features/widgets/editor/track-pointer';
import { WidgetBox, type Handle } from '@/features/widgets/editor/widget-box';
import { useWidgetActions } from '@/features/widgets/hooks';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Drag = { id: string; rect: Rect; guides: Guide[]; index: number | null; line: number };

const COLUMN_GAP = 10;
const LEAVE_COLUMN = 60;
const JOIN_COLUMN = 16;

const clamp = (value: number, min: number, max: number) => {
  return Math.round(Math.max(min, Math.min(max, value)));
};

const select = (id: string | null) => navigate(editorPath(id), { replace: true });

export default function Editor({ selected }: { selected: string | null }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();
  const rects = useWidgetRects(shown.map((item) => item.id));

  const [drag, setDrag] = useState<Drag | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);

  const current = shown.find((item) => item.id === selected);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        event.target.blur();
        return;
      }

      if (selected) {
        select(null);
      } else {
        navigate('/');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const rectsExcept = (id: string, items = shown) => {
    return items.flatMap((item) => {
      const rect = item.id === id ? null : measureWidget(item.id);

      return rect ? [rect] : [];
    });
  };

  const startMove = (event: PointerEvent<HTMLElement>, item: WidgetItem) => {
    const element = widgetElement(item.id);
    const start = measureWidget(item.id);

    if (event.button !== 0 || !element || !start) {
      return;
    }

    select(item.id);

    const screen = screenSize();
    const lines = snapLines(rectsExcept(item.id), screen);
    const column = rectsExcept(
      item.id,
      shown.filter((other) => other.position === null),
    );

    let result: Drag | null = null;

    trackPointer(
      event,
      (move) => {
        const moved = keepOnScreen({ ...start, x: start.x + move.x, y: start.y + move.y }, screen);
        const reach = item.position ? JOIN_COLUMN : LEAVE_COLUMN;
        const index = move.free ? null : columnIndex(moved, column, screen, reach);
        const snapped =
          move.free || index !== null ? { rect: moved, guides: [] } : snapRect(moved, lines);

        const next = index === null ? undefined : column[index];
        const last = column.at(-1);
        const line = next
          ? next.y - COLUMN_GAP
          : last
            ? last.y + last.height + COLUMN_GAP
            : screen.height / 2;

        result = { id: item.id, ...snapped, index, line };

        element.style.setProperty('--drag-x', `${result.rect.x - start.x}px`);
        element.style.setProperty('--drag-y', `${result.rect.y - start.y}px`);
        setDrag(result);
      },
      (finished) => {
        element.style.removeProperty('--drag-x');
        element.style.removeProperty('--drag-y');
        setDrag(null);

        if (!finished || !result) {
          return;
        }

        if (result.index === null) {
          updateWidget(item.id, { position: positionOf(result.rect, screen) });
        } else {
          moveToColumn(item.id, result.index);
        }
      },
    );
  };

  const startResize = (event: PointerEvent<HTMLElement>, item: WidgetItem, handle: Handle) => {
    const start = measureWidget(item.id);

    if (event.button !== 0 || !start) {
      return;
    }

    const { id, type, width } = item;
    const anchor = item.position?.anchor ?? 'center';
    const [horizontal, vertical] = edgesOf(anchor);
    const screen = screenSize();
    const lines = snapLines(rectsExcept(id), screen);
    const pinned = pinnedPoint(start, anchor);
    const zoom = widgetZoom(id, type);

    const corner = {
      x: handle.x > 0 ? start.x + start.width : start.x,
      y: handle.y > 0 ? start.y + start.height : start.y,
    };

    const stretch = (axis: 'x' | 'y', by: number, free: boolean) => {
      const edge = corner[axis] + by;
      const snap = free ? null : snapEdges([edge], lines[axis]);
      const factor = (axis === 'x' ? horizontal : vertical) === 'middle' ? 2 : 1;

      return {
        growth: (by + (snap?.shift ?? 0)) * handle[axis] * factor,
        guides: snap ? [{ axis, at: snap.at }] : [],
      };
    };

    trackPointer(
      event,
      (move) => {
        if (type !== 'embed' && handle.x && handle.y) {
          const pointer = { x: corner.x + move.x, y: corner.y + move.y };
          const next = clamp(zoom * scaleRatio(pinned, corner, pointer), 10, 400);

          setWidgetZoom(id, type, next);

          if (width !== null) {
            updateWidget(id, {
              width: clamp((width * next) / zoom, MIN_WIDTH, screen.width),
            });
          }

          return;
        }

        const across = handle.x ? stretch('x', move.x, move.free) : null;
        const down = handle.y ? stretch('y', move.y, move.free) : null;

        updateWidget(id, {
          ...(across && { width: clamp(start.width + across.growth, MIN_WIDTH, screen.width) }),
          ...(down && { height: clamp(start.height + down.growth, MIN_HEIGHT, screen.height) }),
        });

        setGuides([...(across?.guides ?? []), ...(down?.guides ?? [])]);
      },
      () => setGuides([]),
    );
  };

  const nudge = (event: KeyboardEvent<HTMLElement>, item: WidgetItem) => {
    const box = event.currentTarget;

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove(item.id);
      return;
    }

    const step = event.shiftKey ? 10 : 1;
    const direction = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    const [x, y] = direction as [number, number];

    if (item.position) {
      updateWidget(item.id, { position: moveBy(item.position, x * step, y * step) });
      return;
    }

    const index = shown.filter((other) => other.position === null).indexOf(item) + y;

    if (y && index >= 0) {
      moveToColumn(item.id, index);
      requestAnimationFrame(() => box.focus());
    }
  };

  return createPortal(
    <>
      <div className="fixed inset-0 z-50 overflow-hidden select-none">
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('widgets.editor.deselect')}
          onClick={() => select(null)}
          className="absolute inset-0 cursor-default border-0 bg-black/20 p-0"
        />

        {shown.map((item) => {
          const rect = drag?.id === item.id ? drag.rect : rects[item.id];

          if (!rect) {
            return null;
          }

          return (
            <WidgetBox
              key={item.id}
              item={item}
              name={nameOf(item.id)}
              rect={rect}
              selected={item.id === selected}
              dragging={drag?.id === item.id}
              onMoveStart={(event) => startMove(event, item)}
              onResizeStart={(event, handle) => startResize(event, item, handle)}
              onKeyDown={(event) => nudge(event, item)}
              onSelect={() => select(item.id)}
            />
          );
        })}

        {[...(drag?.guides ?? []), ...guides].map(({ axis, at }) => (
          <div
            key={`${axis}${at}`}
            className={`pointer-events-none absolute z-3 bg-brand ${axis === 'x' ? 'inset-y-0 w-px' : 'inset-x-0 h-px'}`}
            style={axis === 'x' ? { left: at } : { top: at }}
          />
        ))}

        {drag && drag.index !== null && (
          <div
            className="pointer-events-none absolute left-1/2 z-3 h-1 w-60 -translate-1/2 rounded-full bg-brand"
            style={{ top: drag.line }}
          />
        )}
      </div>

      <EditorPanel item={current} />
    </>,
    document.body,
  );
}

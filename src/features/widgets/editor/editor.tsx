import { useEffect, useLayoutEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import {
  columnIndex,
  edgesOf,
  keepOnScreen,
  moveBy,
  overlaps,
  placeBeside,
  pinnedPoint,
  positionOf,
  scaleRatio,
  SCREEN_MARGIN,
  snapEdges,
  snapLines,
  snapRect,
  type Guide,
  type Rect,
  type Size,
} from '@/features/widgets/api/geometry';
import {
  anchorOf,
  COLUMNS,
  columnOf,
  inColumn,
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
import {
  MIN_HEIGHT,
  MIN_WIDTH,
  PANEL_HEIGHT,
  PANEL_WIDTH,
} from '@/features/widgets/editor/size-limits';
import { EditorToolbar } from '@/features/widgets/editor/toolbar';
import { trackPointer } from '@/features/widgets/editor/track-pointer';
import { isTyping, useUndo } from '@/features/widgets/editor/use-undo';
import { WidgetBox, type Handle } from '@/features/widgets/editor/widget-box';
import { useWidgetActions } from '@/features/widgets/hooks';
import type { Column, WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Slot = { side: Column; index: number; line: number };
type Drag = { id: string; rect: Rect; guides: Guide[]; slot: Slot | null };

const COLUMN_GAP = 10;
const LEAVE_COLUMN = 60;
const JOIN_COLUMN = 16;

const LINE = { left: 'left-4', center: 'left-1/2 -translate-x-1/2', right: 'right-4' };

const clamp = (value: number, min: number, max: number) => {
  return Math.round(Math.max(min, Math.min(max, value)));
};

const TOOLBAR = { width: 360, height: 72 };

const toolbarZone = (top: boolean, { width, height }: Size): Rect => ({
  x: (width - TOOLBAR.width) / 2,
  y: top ? 0 : height - TOOLBAR.height,
  ...TOOLBAR,
});

const select = (id: string | null) => navigate(editorPath(id), { replace: true });

export default function Editor({ selected }: { selected: string | null }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();
  const rects = useWidgetRects(shown.map((item) => item.id));

  const [drag, setDrag] = useState<Drag | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [resizing, setResizing] = useState(false);
  const [place, setPlace] = useState<{ x: number; y: number } | null>(null);
  const undo = useUndo();

  const current = shown.find((item) => item.id === selected);
  const currentId = current?.id;
  const slot = current && `${anchorOf(current)} ${current.position === null}`;
  const moving = drag !== null || resizing;

  const taken = (top: boolean) => {
    return shown.some(({ id }) => rects[id] && overlaps(rects[id], toolbarZone(top, screenSize())));
  };

  const toolbarOnTop = taken(false) && !taken(true);

  useLayoutEffect(() => {
    const rect = currentId && !moving && measureWidget(currentId);

    if (!rect) {
      return;
    }

    const { width, height } = screenSize();
    const areaHeight = height - SCREEN_MARGIN - TOOLBAR.height;

    setPlace(
      placeBeside(
        rect,
        { width: PANEL_WIDTH, height: Math.min(PANEL_HEIGHT, areaHeight) },
        {
          x: SCREEN_MARGIN,
          y: toolbarOnTop ? TOOLBAR.height : SCREEN_MARGIN,
          width: width - SCREEN_MARGIN * 2,
          height: areaHeight,
        },
      ),
    );
  }, [currentId, slot, moving, toolbarOnTop]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      if (isTyping(event.target)) {
        (event.target as HTMLElement).blur();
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
    const columns = COLUMNS.map((side) => ({
      side,
      rects: rectsExcept(item.id, inColumn(shown, side)),
      reach: !item.position && columnOf(item) === side ? LEAVE_COLUMN : JOIN_COLUMN,
    }));

    const slotFor = (rect: Rect): Slot | null => {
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

        return { side, index, line };
      }

      return null;
    };

    let result: Drag | null = null;

    trackPointer(
      event,
      (move) => {
        const moved = keepOnScreen({ ...start, x: start.x + move.x, y: start.y + move.y }, screen);
        const slot = move.free ? null : slotFor(moved);
        const snapped = move.free || slot ? { rect: moved, guides: [] } : snapRect(moved, lines);

        result = { id: item.id, ...snapped, slot };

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

        if (result.slot) {
          moveToColumn(item.id, result.slot.index, result.slot.side);
        } else {
          updateWidget(item.id, { position: positionOf(result.rect, screen) });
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
    const anchor = anchorOf(item);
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
        setResizing(true);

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
      () => {
        setGuides([]);
        setResizing(false);
      },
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

    const side = columnOf(item);
    const target = COLUMNS[COLUMNS.indexOf(side) + x];
    const index = x ? Infinity : inColumn(shown, side).indexOf(item) + y;

    if (target && index >= 0) {
      moveToColumn(item.id, index, target);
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
          className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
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
              empty={rects[item.id]?.empty ?? false}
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

        {drag?.slot && (
          <div
            className={`pointer-events-none absolute z-3 h-1 w-60 -translate-y-1/2 rounded-full bg-brand ${LINE[drag.slot.side]}`}
            style={{ top: drag.slot.line }}
          />
        )}
      </div>

      {current && place && (
        <EditorPanel
          key={current.id}
          item={current}
          place={place}
          hidden={moving}
          onSelect={select}
        />
      )}

      <EditorToolbar
        undo={undo}
        top={toolbarOnTop}
        hidden={moving}
        showHint={!current}
        onAdd={select}
      />
    </>,
    document.body,
  );
}

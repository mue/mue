import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { getSetting, useSetting } from '@/lib/settings';

import {
  columnIndex,
  edgesOf,
  keepOnScreen,
  moveBy,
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
  isSide,
  moveToColumn,
  placeAll,
  setWidgetZoom,
  updateWidget,
  useShownWidgets,
  widgetZoom,
} from '@/features/widgets/api/items';
import { PageMenu } from '@/features/widgets/components/page-menu';
import { ControlPanel } from '@/features/widgets/editor/control-panel';
import {
  measureWidget,
  screenSize,
  useWidgetRects,
  widgetElement,
  zoomOf,
} from '@/features/widgets/editor/measure';
import { EditorPanel } from '@/features/widgets/editor/panel';
import { settle, startPush } from '@/features/widgets/editor/push';
import { editorPath } from '@/features/widgets/editor/route';
import {
  MIN_HEIGHT,
  MIN_WIDTH,
  PANEL_HEIGHT,
  PANEL_WIDTH,
} from '@/features/widgets/editor/size-limits';
import { DRAG_THRESHOLD, trackPointer } from '@/features/widgets/editor/track-pointer';
import { UndoButtons } from '@/features/widgets/editor/undo-buttons';
import { isTyping, useUndo } from '@/features/widgets/editor/use-undo';
import { WidgetBox, type Handle } from '@/features/widgets/editor/widget-box';
import { useWidgetActions } from '@/features/widgets/hooks';
import {
  CONTROL_IDS,
  isControl,
  type Column,
  type Position,
  type WidgetItem,
} from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Slot = { column: string; index: number; line: Rect };
type Movable = { id: string; name: string; position: Position | null; item?: WidgetItem };
type Drag = { id: string; rect: Rect; guides: Guide[]; slot: Slot | null };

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

const clamp = (value: number, min: number, max: number) => {
  return Math.round(Math.max(min, Math.min(max, value)));
};

const select = (id: string | null) => navigate(editorPath(id), { replace: true });

export default function Editor({ selected }: { selected: string | null }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();
  const controls = useSetting('widgets.controls');
  const rects = useWidgetRects([...shown.map((item) => item.id), ...CONTROL_IDS]);

  const [drag, setDrag] = useState<Drag | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [resizing, setResizing] = useState(false);
  const [place, setPlace] = useState<{ x: number; y: number } | null>(null);
  const pressed = useRef<{ x: number; y: number } | null>(null);

  useUndo();

  const current = shown.find((item) => item.id === selected);
  const control = isControl(selected) ? selected : null;
  const currentId = current?.id ?? control;

  const slot = current
    ? `${current.position?.anchor} ${columnOf(current)}`
    : control && controls[control].anchor;

  const moving = drag !== null || resizing;

  useLayoutEffect(() => {
    const rect = currentId && !moving && measureWidget(currentId);

    if (!rect) {
      return;
    }

    const { width, height } = screenSize();
    const areaHeight = height - SCREEN_MARGIN * 2;

    setPlace(
      placeBeside(
        rect,
        { width: PANEL_WIDTH, height: Math.min(PANEL_HEIGHT, areaHeight) },
        {
          x: SCREEN_MARGIN,
          y: SCREEN_MARGIN,
          width: width - SCREEN_MARGIN * 2,
          height: areaHeight,
        },
      ),
    );
  }, [currentId, slot, moving]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      if (isTyping(event.target)) {
        (event.target as HTMLElement).blur();
        return;
      }

      navigate('/');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const rectsExcept = (id: string, items = shown) => {
    return items.flatMap((item) => {
      const rect = item.id === id ? null : measureWidget(item.id);

      return rect ? [rect] : [];
    });
  };

  const startMove = (event: PointerEvent<HTMLElement>, { id, item }: Movable) => {
    const element = widgetElement(id);
    const start = measureWidget(id);

    if (event.button !== 0 || !element || !start) {
      return;
    }

    const screen = screenSize();
    const lines = snapLines(rectsExcept(id), screen);
    const joinsGroups = item !== undefined && item.type !== 'group';
    const push = startPush(id, joinsGroups);

    const columns = COLUMNS.map((side) => ({
      side,
      rects: rectsExcept(id, inColumn(shown, side)),
      reach: item && !item.position && columnOf(item) === side ? LEAVE_COLUMN : JOIN_COLUMN,
    }));

    const groups = shown.flatMap((group) => {
      const area = joinsGroups && group.type === 'group' ? measureWidget(group.id) : null;

      return area
        ? [{ id: group.id, area, members: rectsExcept(id, inColumn(shown, group.id)) }]
        : [];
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
        if (!result && selected && selected !== id) {
          select(null);
        }

        const moved = keepOnScreen({ ...start, x: start.x + move.x, y: start.y + move.y }, screen);
        const point = { x: event.clientX + move.x, y: event.clientY + move.y };
        const slot = move.free ? null : slotFor(moved, point);

        if (move.free || slot) {
          push.clear();
          result = { id, rect: moved, guides: [], slot };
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

        push.end(finished);

        if (!result) {
          select(id);
          return;
        }

        if (!finished) {
          return;
        }

        if (result.slot) {
          moveToColumn(id, result.slot.index, result.slot.column);
        } else {
          placeAll({ [id]: positionOf(result.rect, screen) });
        }

        if (!free) {
          settle(id);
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
    const push = startPush(id);
    const scale = zoomOf(widgetElement(id));

    const pushOthers = () => {
      requestAnimationFrame(() => push.preview(item.position && measureWidget(id)));
    };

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
        pushOthers();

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
          ...(across && {
            width: clamp((start.width + across.growth) / scale, MIN_WIDTH, screen.width),
          }),
          ...(down && {
            height: clamp((start.height + down.growth) / scale, MIN_HEIGHT, screen.height),
          }),
        });

        setGuides([...(across?.guides ?? []), ...(down?.guides ?? [])]);
      },
      (finished) => {
        setGuides([]);
        setResizing(false);
        push.end(finished);

        if (finished) {
          settle(id);
        }
      },
    );
  };

  const nudge = (event: KeyboardEvent<HTMLElement>, { id, item, position }: Movable) => {
    const box = event.currentTarget;

    if (item && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      remove(id);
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

    if (position) {
      placeAll({ [id]: moveBy(position, x * step, y * step) });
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

  const controlNames = {
    navbar: t('navbar.settings.title'),
    photo: t('widgets.editor.photo'),
  };

  const movables: Movable[] = [
    ...CONTROL_IDS.map((id) => ({ id, name: controlNames[id], position: controls[id] })),
    ...shown.map((item) => ({ id: item.id, name: nameOf(item.id), position: item.position, item })),
  ];

  return createPortal(
    <>
      <div className="fixed inset-0 z-50 overflow-hidden select-none">
        <PageMenu
          onAdd={(id) => {
            select(id);
            settle(id);
          }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={t('common.actions.close')}
            onPointerDown={({ clientX, clientY }) => {
              const menuOpen = document.querySelector('[role="menu"]') !== null;

              pressed.current = menuOpen ? null : { x: clientX, y: clientY };
            }}
            onClick={({ clientX, clientY }) => {
              const start = pressed.current;

              if (start && Math.hypot(clientX - start.x, clientY - start.y) < DRAG_THRESHOLD) {
                navigate('/');
              }
            }}
            className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
          />
        </PageMenu>

        {movables.map((movable) => {
          const { id, item, name } = movable;
          const rect = drag?.id === id ? drag.rect : rects[id];

          if (!rect?.width) {
            return null;
          }

          return (
            <WidgetBox
              key={id}
              item={item}
              name={name}
              rect={rect}
              selected={id === selected}
              dragging={drag?.id === id}
              empty={rects[id]?.empty ?? false}
              onMoveStart={(event) => startMove(event, movable)}
              onResizeStart={(event, handle) => item && startResize(event, item, handle)}
              onKeyDown={(event) => nudge(event, movable)}
              onSelect={() => select(id)}
            />
          );
        })}

        {[...(drag?.guides ?? []), ...guides].map(({ axis, at }) => (
          <div
            key={`${axis}${at}`}
            className={`pointer-events-none absolute z-4 bg-brand ${axis === 'x' ? 'inset-y-0 w-px' : 'inset-x-0 h-px'}`}
            style={axis === 'x' ? { left: at } : { top: at }}
          />
        ))}

        {drag?.slot && (
          <div
            className="pointer-events-none absolute top-0 left-0 z-4 rounded-full bg-brand"
            style={{
              width: drag.slot.line.width,
              height: drag.slot.line.height,
              translate: `${drag.slot.line.x}px ${drag.slot.line.y}px`,
            }}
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

      {control && place && (
        <ControlPanel
          key={control}
          id={control}
          title={controlNames[control]}
          place={place}
          hidden={moving}
        />
      )}

      {(!currentId || moving) && (
        <div
          role="toolbar"
          aria-label={t('widgets.editor.title')}
          className="settings fixed end-4 bottom-4 z-100 flex items-center gap-0.5 rounded-[14px] bg-background py-1.5 ps-3.5 pe-1.5 text-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/60%)] ring-1 ring-border duration-150 animate-in fade-in"
        >
          <span className="me-2 text-[14px] font-semibold">{t('widgets.editor.title')}</span>
          <UndoButtons />
        </div>
      )}
    </>,
    document.body,
  );
}

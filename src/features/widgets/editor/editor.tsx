import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { whenIdle } from '@/utils/page/when-idle';
import { zoomOf } from '@/utils/page/zoom-of';

import {
  edgesOf,
  moveBy,
  pinnedPoint,
  scaleRatio,
  SCREEN_MARGIN,
} from '@/features/widgets/api/geometry/anchors';
import { overlaps } from '@/features/widgets/api/geometry/overlap';
import { placePanel, type PanelSpot } from '@/features/widgets/api/geometry/panel';
import { snapEdges, snapLines, type Guide } from '@/features/widgets/api/geometry/snapping';
import {
  moveToColumn,
  placeAll,
  setWidgetZoom,
  updateWidget,
} from '@/features/widgets/api/items/change';
import {
  anchorOf,
  COLUMNS,
  columnOf,
  inColumn,
  isSide,
  widgetZoom,
} from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { isPair } from '@/features/widgets/api/pairs';
import { PageMenu } from '@/features/widgets/components/menus/page-menu';
import {
  measureWidget,
  screenSize,
  useWidgetRects,
  widgetElement,
} from '@/features/widgets/editor/measure';
import { leavePair } from '@/features/widgets/editor/moving/leave-pair';
import { MoveGuides } from '@/features/widgets/editor/moving/move-guides';
import { settle, startPush } from '@/features/widgets/editor/moving/push';
import { DRAG_THRESHOLD, trackPointer } from '@/features/widgets/editor/moving/track-pointer';
import { rectsOf, useMove, type Movable } from '@/features/widgets/editor/moving/use-move';
import { ControlPanel } from '@/features/widgets/editor/panel/control-panel';
import { EditorPanel } from '@/features/widgets/editor/panel/panel';
import { editorPath } from '@/features/widgets/editor/route';
import {
  MIN_HEIGHT,
  MIN_WIDTH,
  PANEL_HEIGHT,
  PANEL_WIDTH,
} from '@/features/widgets/editor/size-limits';
import { UndoButtons } from '@/features/widgets/editor/undo/undo-buttons';
import { isTyping, useUndo } from '@/features/widgets/editor/undo/use-undo';
import { WidgetBox, type Handle } from '@/features/widgets/editor/widget-box';
import { useWidgetActions } from '@/features/widgets/hooks';
import { VIEWS } from '@/features/widgets/registry/views';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import {
  CONTROL_IDS,
  isControl,
  type Position,
  type WidgetItem,
} from '@/features/widgets/settings';

type EditorItem = Movable & { name: string; position: Position | null };

const clamp = (value: number, min: number, max: number) => {
  return Math.round(Math.max(min, Math.min(max, value)));
};

const focusPanel = () => {
  document.querySelector<HTMLElement>('[data-editor-panel] [data-panel-body]')?.focus();
};

const select = (id: string | null) => navigate(editorPath(id), { replace: true });

function wrappedWidth(id: string, width: number) {
  const text = widgetElement(id)?.querySelector('.quote');

  if (!text) {
    return null;
  }

  const range = document.createRange();

  range.selectNodeContents(text);

  const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));

  return lines.size > 1 ? width : null;
}

export default function Editor({ selected }: { selected: string | null }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();
  const controls = useSetting('widgets.controls');
  const rects = useWidgetRects([...shown.map((item) => item.id), ...CONTROL_IDS]);

  const [guides, setGuides] = useState<Guide[]>([]);
  const [resizing, setResizing] = useState(false);
  const [place, setPlace] = useState<PanelSpot | null>(null);
  const [held, setHeld] = useState(false);
  const pressed = useRef<{ x: number; y: number } | null>(null);

  const { drag, startMove } = useMove({
    onStart: (id) => {
      if (selected && selected !== id) {
        select(null);
      }
    },
    onClick: select,
  });

  useUndo();

  const preloadPages = useEffectEvent(() => {
    whenIdle(() => {
      new Set(shown.map(({ type }) => type)).forEach((type) => void VIEWS[type].quick.preload());
    });
  });

  useEffect(() => preloadPages(), []);

  const current = shown.find((item) => item.id === selected);
  const control = isControl(selected) ? selected : null;
  const currentId = current?.id ?? control;

  const slot = current
    ? `${current.position?.anchor} ${columnOf(current)}`
    : control && controls[control].anchor;

  const moving = drag !== null || resizing;

  const rect = currentId ? rects[currentId] : undefined;
  const rectKey = rect && JSON.stringify(rect);

  const placeAgain = useEffectEvent((keep: boolean) => {
    const target = currentId && !moving && measureWidget(currentId);

    if (!target) {
      return;
    }

    const panel = document.querySelector('[data-editor-panel]')?.getBoundingClientRect();

    if (keep && panel && !overlaps(panel, target)) {
      return;
    }

    const { width, height } = screenSize();

    setPlace(
      placePanel(
        target,
        { width: PANEL_WIDTH, height: PANEL_HEIGHT },
        {
          x: SCREEN_MARGIN,
          y: SCREEN_MARGIN,
          width: width - SCREEN_MARGIN * 2,
          height: height - SCREEN_MARGIN * 2,
        },
      ),
    );
  });

  useLayoutEffect(() => placeAgain(false), [currentId, slot, moving]);

  useEffect(() => {
    if (!held) {
      placeAgain(true);
    }
  }, [rectKey, held]);

  useEffect(() => {
    const hold = () => setHeld(true);
    const release = () => setHeld(false);
    const fit = () => placeAgain(false);

    window.addEventListener('pointerdown', hold, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    window.addEventListener('resize', fit);

    return () => {
      window.removeEventListener('pointerdown', hold, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      window.removeEventListener('resize', fit);
    };
  }, []);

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

  const startResize = (event: PointerEvent<HTMLElement>, item: WidgetItem, handle: Handle) => {
    const start = measureWidget(item.id);

    if (event.button !== 0 || !start) {
      return;
    }

    const { id, type } = item;
    const anchor = anchorOf(item);
    const [horizontal, vertical] = edgesOf(anchor);
    const screen = screenSize();
    const lines = snapLines(rectsOf(shown, id), screen);
    const pinned = pinnedPoint(start, anchor);
    const zoom = widgetZoom(id, type);
    const push = startPush(id);
    const scale = zoomOf(widgetElement(id));
    const width = item.width ?? (type === 'quote' ? wrappedWidth(id, start.width / scale) : null);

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

  const nudge = (event: KeyboardEvent<HTMLElement>, { id, item, position }: EditorItem) => {
    const box = event.currentTarget;

    if (item && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      remove(id);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      focusPanel();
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

  const controlNames = {
    photo: t('widgets.editor.photo'),
  };

  const movables: EditorItem[] = [
    ...CONTROL_IDS.map((id) => ({ id, name: controlNames[id], position: controls[id] })),
    ...shown
      .filter((item) => !isPair(shown, item))
      .map((item) => ({ id: item.id, name: nameOf(item.id), position: item.position, item })),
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
              editing={selected !== null}
              onMoveStart={(event) => startMove(event, movable)}
              onResizeStart={(event, handle) => item && startResize(event, item, handle)}
              onKeyDown={(event) => nudge(event, movable)}
              onSelect={() => select(id)}
            />
          );
        })}

        <MoveGuides guides={[...(drag?.guides ?? []), ...guides]} slot={drag?.slot} />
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

import { useState, type PointerEvent } from 'react';

import { zoomOf } from '@/utils/page/zoom-of';

import { edgesOf, pinnedPoint, scaleRatio } from '@/features/widgets/api/geometry/anchors';
import { snapEdges, snapLines, type Guide } from '@/features/widgets/api/geometry/snapping';
import { setWidgetZoom, updateWidget } from '@/features/widgets/api/items/change';
import { anchorOf, widgetZoom } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { settle, startPush } from '@/features/widgets/editor/moving/push';
import { trackPointer } from '@/features/widgets/editor/moving/track-pointer';
import { rectsOf } from '@/features/widgets/editor/moving/use-move';
import { MIN_HEIGHT, MIN_WIDTH } from '@/features/widgets/editor/size-limits';
import type { Handle } from '@/features/widgets/editor/widget-box';
import type { WidgetItem } from '@/features/widgets/settings';

const SMALLEST_ZOOM = 10;
const LARGEST_ZOOM = 400;

const clamp = (value: number, min: number, max: number) => {
  return Math.round(Math.max(min, Math.min(max, value)));
};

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

export function useResize() {
  const shown = useShownWidgets();

  const [guides, setGuides] = useState<Guide[]>([]);
  const [resizing, setResizing] = useState(false);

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
          const next = clamp(
            zoom * scaleRatio(pinned, corner, pointer),
            SMALLEST_ZOOM,
            LARGEST_ZOOM,
          );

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

  return { guides, resizing, startResize };
}

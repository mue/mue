import { useEffect } from 'react';

import { useSetting } from '@/lib/settings';
import { zoomOf } from '@/utils/zoom-of';

import { keepApart, type Pinned, type Rect } from '@/features/widgets/api/geometry';
import { columnOf, useShownWidgets } from '@/features/widgets/api/items';
import { isButton } from '@/features/widgets/definitions';
import { screenSize, widgetElement } from '@/features/widgets/editor/measure';
import type { Anchor, WidgetItem } from '@/features/widgets/settings';

const PROPERTIES = ['--clear-x', '--clear-y'];
const EXPANDED = ':hover, [data-open="true"], :focus-within';

const anchorOf = (item: WidgetItem): Anchor => {
  const column = columnOf(item);

  return item.position?.anchor ?? (column === 'left' || column === 'right' ? column : 'center');
};

const offsetOf = (element: HTMLElement, property: string) => {
  return (parseFloat(element.style.getPropertyValue(property)) || 0) * zoomOf(element);
};

const clear = (id: string) => {
  const style = widgetElement(id)?.style;

  PROPERTIES.forEach((property) => style?.removeProperty(property));
};

function restingRect(id: string): Rect | null {
  const element = widgetElement(id);

  if (!element) {
    return null;
  }

  const { x, y, width, height } = element.getBoundingClientRect();
  const [left = 0, top = 0] = PROPERTIES.map((property) => offsetOf(element, property));

  return width && height ? { x: x - left, y: y - top, width, height } : null;
}

export function useKeptApart(active: boolean) {
  const shown = useShownWidgets();
  const photo = useSetting('widgets.controls.photo');
  const enabled = useSetting('widgets.push') && active;

  useEffect(() => {
    const inside = new Set(shown.filter(({ type }) => type === 'group').map(({ id }) => id));

    const outside = shown.filter((item) => {
      return item.type !== 'embed' && (item.position || !inside.has(item.column ?? ''));
    });

    const bodies = [
      ...outside.map((item) => ({
        id: item.id,
        anchor: anchorOf(item),
        fixed: !item.position || isButton(item.type),
      })),
      { id: 'photo', anchor: photo.anchor, fixed: false },
    ];

    if (!enabled) {
      bodies.forEach(({ id }) => clear(id));
      return;
    }

    let frame = 0;

    const arrange = () => {
      if (widgetElement('photo')?.matches(EXPANDED)) {
        return;
      }

      const measured = bodies.flatMap(({ id, anchor, fixed }) => {
        const rect = restingRect(id);

        return rect ? [{ id, anchor, fixed, rect }] : [];
      });

      const fixed: Pinned[] = measured.filter((body) => body.fixed);
      const free = measured.filter((body) => !body.fixed);
      const moved = new Map(keepApart(fixed, free, screenSize()).map(({ id, rect }) => [id, rect]));

      for (const { id, rect } of free) {
        const element = widgetElement(id);
        const next = moved.get(id);

        if (!element || !next) {
          clear(id);
          continue;
        }

        const scale = zoomOf(element);

        element.style.setProperty('--clear-x', `${(next.x - rect.x) / scale}px`);
        element.style.setProperty('--clear-y', `${(next.y - rect.y) / scale}px`);
      }
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(arrange);
    };

    const sizes = new ResizeObserver(() => {
      if (!document.querySelector('#widgets')?.contains(document.activeElement)) {
        schedule();
      }
    });

    for (const { id } of bodies) {
      const element = widgetElement(id);

      if (element && id !== 'photo') {
        sizes.observe(element);
      }
    }

    schedule();
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [shown, photo, enabled]);
}

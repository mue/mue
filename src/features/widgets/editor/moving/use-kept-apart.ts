import { useLayoutEffect, useMemo, useState } from 'react';

import { settingsStore, useSetting } from '@/lib/settings';
import { zoomOf } from '@/utils/page/zoom-of';

import { middleY, type Rect } from '@/features/widgets/api/geometry/anchors';
import { fitsTogether, keepApart, type Pinned } from '@/features/widgets/api/geometry/overlap';
import { columnOf, isShownAsButton } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { staysPinned } from '@/features/widgets/components/frame/stack';
import { screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { isButton } from '@/features/widgets/registry/registry';
import type { Anchor, WidgetItem } from '@/features/widgets/settings';

const PROPERTIES = ['--clear-x', '--clear-y'];
const EXPANDED = ':hover, [data-open="true"], :focus-within';

const PHONE = 640;
const SMALL = { width: 1024, height: 640 };
const SCALES = [1, 0.9, 0.8, 0.7];
const TOOLBAR = 150;
const GAP = 16;

type Body = Pinned & { fixed: boolean; pinned: boolean };
type Stack = { key: string; width: number; height: number; top: number; bottom: number };

const anchorOf = (item: WidgetItem): Anchor => {
  const column = columnOf(item);

  return item.position?.anchor ?? (column === 'left' || column === 'right' ? column : 'center');
};

const isPinned = (item: WidgetItem) => {
  return staysPinned(item, isButton(item.type) || isShownAsButton(settingsStore.getState(), item));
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

function move(id: string, from: Rect, to: Rect) {
  const element = widgetElement(id);

  if (element) {
    const scale = zoomOf(element);

    element.style.setProperty('--clear-x', `${(to.x - from.x) / scale}px`);
    element.style.setProperty('--clear-y', `${(to.y - from.y) / scale}px`);
  }
}

function sizesOf(ids: string[]) {
  return ids.map((id) => {
    const element = widgetElement(id);

    return element ? `${element.offsetWidth}x${element.offsetHeight}` : null;
  });
}

function setScale(scale: number) {
  const page = document.getElementById('widgets');

  if (scale === 1) {
    page?.style.removeProperty('zoom');
  } else {
    page?.style.setProperty('zoom', String(scale));
  }
}

function spaceBetween(bodies: Body[], height: number) {
  const pinned = bodies.filter((body) => body.pinned).map(({ rect }) => rect);
  const above = pinned.filter((rect) => middleY(rect) < height / 2);
  const below = pinned.filter((rect) => middleY(rect) >= height / 2);

  return {
    top: Math.max(0, ...above.map((rect) => rect.y + rect.height)) + GAP,
    bottom: Math.max(0, ...below.map((rect) => height - rect.y)) + GAP,
  };
}

export function useKeptApart(active: boolean) {
  const shown = useShownWidgets();
  const photo = useSetting('widgets.controls.photo');
  const enabled = useSetting('widgets.push') && active;

  const [stack, setStack] = useState<Stack | null>(null);
  const [scaled, setScaled] = useState(false);

  const key = useMemo(() => {
    const places = shown.map(({ id, position, column, width, height }) => {
      return [id, position, column, width, height];
    });

    return JSON.stringify([places, photo]);
  }, [shown, photo]);

  const stacked = enabled && stack?.key === key ? stack : null;

  useLayoutEffect(() => {
    const groups = new Set(shown.filter(({ type }) => type === 'group').map(({ id }) => id));
    const outside = shown.filter(({ position, column }) => position || !groups.has(column ?? ''));
    const ids = [...outside.map(({ id }) => id), 'photo'];

    const reset = () => {
      ids.forEach(clear);
      setScale(1);
    };

    if (!enabled) {
      reset();
      setScaled(false);
      return;
    }

    if (stacked) {
      reset();

      const leave = () => {
        const { width, height } = screenSize();

        if (width !== stacked.width || height > stacked.height + TOOLBAR) {
          setStack(null);
        }
      };

      const known = new Map<HTMLElement, number>();

      const sizes = new ResizeObserver(() => {
        const page = document.getElementById('widgets');
        const changed = [...known].filter(([element, height]) => element.offsetHeight !== height);
        const roomy = page && page.scrollHeight <= page.clientHeight;

        changed.forEach(([element]) => known.set(element, element.offsetHeight));

        if (changed.length > 0 && roomy && !page.contains(document.activeElement)) {
          setStack(null);
        }
      });

      for (const { id } of outside) {
        const element = widgetElement(id);

        if (element) {
          known.set(element, element.offsetHeight);
          sizes.observe(element);
        }
      }

      window.addEventListener('resize', leave);

      return () => {
        sizes.disconnect();
        window.removeEventListener('resize', leave);
      };
    }

    const measure = (phone: boolean): Body[] => {
      const widgets = outside
        .filter(({ type }) => phone || type !== 'embed')
        .map((item) => ({
          id: item.id,
          anchor: anchorOf(item),
          fixed: !item.position || isButton(item.type),
          pinned: isPinned(item),
        }));

      return [
        ...widgets,
        { id: 'photo', anchor: photo.anchor, fixed: false, pinned: true },
      ].flatMap((body) => {
        const rect = restingRect(body.id);

        return rect ? [{ ...body, rect }] : [];
      });
    };

    const separate = (bodies: Body[]) => {
      const screen = screenSize();
      const free = bodies.filter((body) => !body.fixed);

      const moved = new Map(
        keepApart(
          bodies.filter((body) => body.fixed),
          free,
          screen,
        ).map(({ id, rect }) => [id, rect]),
      );

      for (const { id, rect } of free) {
        const next = moved.get(id);

        if (next) {
          move(id, rect, next);
        } else {
          clear(id);
        }
      }

      const placed = bodies.map((body) => ({ ...body, rect: moved.get(body.id) ?? body.rect }));

      return fitsTogether(placed, screen);
    };

    let arranged: (string | null)[] = [];

    const changedSize = () => {
      return sizesOf(ids).some((size, index) => size === null || size !== arranged[index]);
    };

    const arrange = () => {
      if (widgetElement('photo')?.matches(EXPANDED)) {
        return;
      }

      arranged = sizesOf(ids);

      const { width, height } = screenSize();
      const phone = width < PHONE;
      const small = phone || width < SMALL.width || height < SMALL.height;
      const scales = phone || !small ? [1] : SCALES;

      for (const scale of scales) {
        setScale(scale);

        if (separate(measure(phone)) || !small) {
          setScaled(scale !== 1);
          return;
        }
      }

      reset();
      setScaled(false);
      setStack({ key, width, height, ...spaceBetween(measure(phone), height) });
    };

    let frame = 0;

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(arrange);
    };

    const sizes = new ResizeObserver(() => {
      const typing = document.querySelector('#widgets')?.contains(document.activeElement);

      if (!typing && changedSize()) {
        schedule();
      }
    });

    for (const { id } of outside) {
      const element = widgetElement(id);

      if (element) {
        sizes.observe(element);
      }
    }

    arrange();
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [shown, photo, enabled, key, stacked]);

  return { stacked, arranged: scaled || stacked !== null };
}

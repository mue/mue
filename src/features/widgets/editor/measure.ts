import { useEffect, useState } from 'react';

import { type Rect } from '@/features/widgets/api/geometry/anchors';

export type Rects = Record<string, Rect & { empty: boolean }>;

export const screenSize = () => ({ width: window.innerWidth, height: window.innerHeight });

export const widgetElement = (id: string) => {
  const name = CSS.escape(id);

  return document.querySelector<HTMLElement>(
    `#widgets [data-widget='${name}'], [data-control='${name}']`,
  );
};

export function measureWidget(id: string): Rect | null {
  const element = widgetElement(id);

  if (!element) {
    return null;
  }

  const { x, y, width, height } = element.getBoundingClientRect();

  return { x, y, width, height };
}

export function useWidgetRects(ids: string[], gap = 0) {
  const key = JSON.stringify(ids);

  const [rects, setRects] = useState<Rects>({});

  useEffect(() => {
    let last = '';
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const again = () => {
      frame = requestAnimationFrame(measure);
    };

    const measure = () => {
      const next: Rects = {};

      for (const id of JSON.parse(key) as string[]) {
        const rect = measureWidget(id);

        if (rect) {
          next[id] = { ...rect, empty: !widgetElement(id)?.childElementCount };
        }
      }

      const signature = JSON.stringify(next);

      if (signature !== last) {
        last = signature;
        setRects(next);
      }

      if (gap) {
        timer = setTimeout(again, gap);
      } else {
        again();
      }
    };

    measure();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [key, gap]);

  return rects;
}

import { useEffect, useState } from 'react';

import type { Rect } from '@/features/widgets/api/geometry';

export type Rects = Record<string, Rect & { empty: boolean }>;

export const screenSize = () => ({ width: window.innerWidth, height: window.innerHeight });

export const widgetElement = (id: string) => {
  return document.querySelector<HTMLElement>(`#widgets > [data-widget='${CSS.escape(id)}']`);
};

export function measureWidget(id: string): Rect | null {
  const element = widgetElement(id);

  if (!element) {
    return null;
  }

  const { x, y, width, height } = element.getBoundingClientRect();

  return { x, y, width, height };
}

const PAGE_CONTROLS = ['.navbar', '.photoInformationHolder'];

export function measureObstacles(widgets: { id: string }[]): Rect[] {
  const controls = PAGE_CONTROLS.flatMap((selector) => {
    const rect = document.querySelector(selector)?.getBoundingClientRect();

    return rect?.width ? [rect] : [];
  });

  return [...controls, ...widgets.flatMap(({ id }) => measureWidget(id) ?? [])];
}

export function useWidgetRects(ids: string[]) {
  const key = JSON.stringify(ids);

  const [rects, setRects] = useState<Rects>({});

  useEffect(() => {
    let last = '';
    let frame = 0;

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

      frame = requestAnimationFrame(measure);
    };

    measure();
    return () => cancelAnimationFrame(frame);
  }, [key]);

  return rects;
}

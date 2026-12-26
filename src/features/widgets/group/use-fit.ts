import { useLayoutEffect, useState, type RefObject } from 'react';

import { roomFor } from '@/features/widgets/api/geometry/anchors';
import { screenSize } from '@/features/widgets/editor/measure';
import type { Position } from '@/features/widgets/settings';

const GROW_FROM = 1.02;

export function useFit(content: RefObject<HTMLElement | null>, position: Position | null) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const element = content.current;

    if (!element) {
      return;
    }

    let size = { width: 0, height: 0 };

    const fit = () => {
      const columns = element.closest('[data-column]') ? 3 : 1;
      const room = roomFor(position, columns, screenSize());

      const next = Math.min(1, room.width / size.width, room.height / size.height);

      setScale((current) => (next < current || next > current * GROW_FROM ? next : current));
    };

    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.borderBoxSize[0];

      if (box?.inlineSize && box.blockSize) {
        size = { width: box.inlineSize, height: box.blockSize };
        fit();
      }
    });

    observer.observe(element);
    window.addEventListener('resize', fit);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [content, position]);

  return scale;
}

import type { PointerEvent } from 'react';

type Point = { x: number; y: number; event: PointerEvent<HTMLElement> };

type Drag = {
  onMove: (point: Point) => void;
  onEnd?: (point: Point) => void;
};

export function dragHandlers({ onMove, onEnd }: Drag) {
  const pointOf = (event: PointerEvent<HTMLElement>): Point => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();

    return { x: (event.clientX - left) / width, y: (event.clientY - top) / height, event };
  };

  const held = (event: PointerEvent<HTMLElement>) => {
    return event.currentTarget.hasPointerCapture(event.pointerId);
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        return;
      }

      event.currentTarget.setPointerCapture(event.pointerId);
      onMove(pointOf(event));
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (held(event)) {
        onMove(pointOf(event));
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (held(event)) {
        onEnd?.(pointOf(event));
      }
    },
  };
}

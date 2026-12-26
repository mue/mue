import type { PointerEvent } from 'react';

export type Move = { x: number; y: number; free: boolean };

export const DRAG_THRESHOLD = 4;

export function trackPointer(
  event: PointerEvent<HTMLElement>,
  onMove: (move: Move) => void,
  onEnd: (finished: boolean) => void,
) {
  const target: HTMLElement = event.currentTarget;
  const { pointerId, clientX, clientY } = event;
  const listeners = new AbortController();
  const { signal } = listeners;

  let moving = false;

  const end = (finished: boolean) => {
    listeners.abort();
    onEnd(finished && moving);
  };

  target.setPointerCapture(pointerId);

  target.addEventListener(
    'pointermove',
    (move) => {
      const x = move.clientX - clientX;
      const y = move.clientY - clientY;

      moving ||= Math.hypot(x, y) >= DRAG_THRESHOLD;

      if (moving) {
        onMove({ x, y, free: move.altKey });
      }
    },
    { signal },
  );

  target.addEventListener('pointerup', () => end(true), { signal });
  target.addEventListener('pointercancel', () => end(false), { signal });
}

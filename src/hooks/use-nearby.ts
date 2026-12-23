import { useEffect, useState, type RefObject } from 'react';

const REACH_X = 150;
const REACH_Y = 16;

export function useNearby(target: RefObject<HTMLElement | null>, active: boolean) {
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }

    const track = ({ clientX, clientY }: PointerEvent) => {
      const box = target.current?.getBoundingClientRect();

      setNearby(
        box !== undefined &&
          clientX >= box.left - REACH_X &&
          clientX <= box.right + REACH_X &&
          clientY >= box.top - REACH_Y &&
          clientY <= box.bottom + REACH_Y,
      );
    };

    const leave = () => setNearby(false);
    const root = document.documentElement;

    document.addEventListener('pointermove', track, { passive: true });
    document.addEventListener('pointerdown', track, { passive: true });
    root.addEventListener('pointerleave', leave);

    return () => {
      document.removeEventListener('pointermove', track);
      document.removeEventListener('pointerdown', track);
      root.removeEventListener('pointerleave', leave);
    };
  }, [target, active]);

  return nearby;
}

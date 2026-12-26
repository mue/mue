import { useState } from 'react';

import { roomForPill } from '@/features/widgets/api/geometry/buttons';
import { screenSize } from '@/features/widgets/editor/measure';

const PLENTY = { above: true, below: true };

export function usePillRoom() {
  const [room, setRoom] = useState(PLENTY);

  const measure = (element: Element | null | undefined) => {
    if (!element || !matchMedia('(hover: hover)').matches) {
      return;
    }

    const next = roomForPill(element.getBoundingClientRect(), screenSize());

    setRoom((current) => {
      return current.above === next.above && current.below === next.below ? current : next;
    });
  };

  return { room, measure };
}

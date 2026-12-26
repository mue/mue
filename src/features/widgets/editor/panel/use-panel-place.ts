import { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';

import { SCREEN_MARGIN, type Rect } from '@/features/widgets/api/geometry/anchors';
import { overlaps } from '@/features/widgets/api/geometry/overlap';
import { placePanel, type PanelSpot } from '@/features/widgets/api/geometry/panel';
import { measureWidget, screenSize } from '@/features/widgets/editor/measure';
import { PANEL_HEIGHT, PANEL_WIDTH } from '@/features/widgets/editor/size-limits';

const PANEL = { width: PANEL_WIDTH, height: PANEL_HEIGHT };

function usePointerHeld() {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const release = () => setHeld(false);

    window.addEventListener('pointerdown', () => setHeld(true), options);
    window.addEventListener('pointerup', release, options);
    window.addEventListener('pointercancel', release, options);

    return () => listeners.abort();
  }, []);

  return held;
}

function screenArea(): Rect {
  const { width, height } = screenSize();

  return {
    x: SCREEN_MARGIN,
    y: SCREEN_MARGIN,
    width: width - SCREEN_MARGIN * 2,
    height: height - SCREEN_MARGIN * 2,
  };
}

type Options = { id: string | null; slot: string | null; rect?: Rect; moving: boolean };

export function usePanelPlace({ id, slot, rect, moving }: Options) {
  const [place, setPlace] = useState<PanelSpot | null>(null);
  const held = usePointerHeld();
  const rectKey = rect && JSON.stringify(rect);

  const placeAgain = useEffectEvent((keep: boolean) => {
    const target = id && !moving && measureWidget(id);

    if (!target) {
      return;
    }

    const panel = document.querySelector('[data-editor-panel]')?.getBoundingClientRect();

    if (keep && panel && !overlaps(panel, target)) {
      return;
    }

    setPlace(placePanel(target, PANEL, screenArea()));
  });

  useLayoutEffect(() => placeAgain(false), [id, slot, moving]);

  useEffect(() => {
    if (!held) {
      placeAgain(true);
    }
  }, [rectKey, held]);

  useEffect(() => {
    const fit = () => placeAgain(false);

    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return place;
}

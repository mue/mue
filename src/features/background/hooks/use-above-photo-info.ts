import { useLayoutEffect, useState } from 'react';
import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';

import { shownBackground } from '@/features/background/state';

const GAP = 8;

export function useAbovePhotoInfo() {
  const { anchor, y } = useSetting('widgets.controls.photo');
  const enabled = useSetting('background.photoInformation');
  const info = useStore(shownBackground, (state) => state.arriving ?? state.data?.photoInfo);

  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const element = document.querySelector<HTMLElement>('[data-control="photo"]');

    if (!element) {
      setHeight(0);
      return;
    }

    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));

    observer.observe(element);

    return () => observer.disconnect();
  }, [info, enabled]);

  return anchor === 'bottom-left' && height > 0 ? y + height + GAP : undefined;
}

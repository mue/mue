import type { CSSProperties } from 'react';

import { useSetting } from '@/lib/settings';

import { widgetVars } from '@/features/widgets/appearance';
import { usePageLook } from '@/features/widgets/components/frame/use-widget-look';

export const timing = 'delay-120 duration-450 ease-out-expo motion-reduce:transition-none';

export function usePhotoLayout() {
  const layout = useSetting('photoInfo.layout');
  const legacy = useSetting('app.widgetStyle') === 'legacy';

  return legacy ? 'text' : layout;
}

export function usePhotoLook() {
  const page = usePageLook();
  const colour = useSetting('photoInfo.colour');
  const surface = useSetting('photoInfo.surface');
  const own = widgetVars({ colour, surface });

  return { ...page, ...own, ...(own.color && { '--page-text': own.color }) } as CSSProperties;
}

export const photoCard =
  'photoInformation glass z-99 flex max-w-[min(400px,var(--photo-room))] flex-col overflow-hidden page-fade';

export const photoZoom = (zoom: number) => {
  return {
    zoom: zoom / 100,
    '--photo-room': `calc((100vw - 32px) / ${zoom / 100})`,
  } as CSSProperties;
};

import { cn } from 'cn';
import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';

import { videoFilter, type FilterSettings } from '@/features/background/media/filters';
import { paintOf } from '@/features/background/media/paint';
import { shownBackground } from '@/features/background/state';

const STAGE_WIDTH = 860;

const layer = 'absolute inset-0 size-full';

export function Photo({ filters }: { filters?: FilterSettings }) {
  const { url, video, style } = useStore(shownBackground, (state) => state.data) ?? {};

  const saved = {
    blur: useSetting('background.blur'),
    brightness: useSetting('background.brightness'),
    filter: useSetting('background.filter'),
    amount: useSetting('background.filterAmount'),
  };

  const shown = filters ?? saved;
  const blur = shown.blur * Math.min(1, STAGE_WIDTH / window.innerWidth);

  const effects = {
    inset: blur * -2,
    filter: videoFilter({ ...shown, blur }),
  };

  return (
    <span aria-hidden className={cn(layer, 'block overflow-hidden bg-[#2e2e2e]')}>
      <span
        className="absolute block transition-[filter] duration-400 ease-in-out motion-reduce:transition-none"
        style={{ ...effects, background: paintOf(style) }}
      >
        {url &&
          (video ? (
            <video muted preload="metadata" src={url} className={cn(layer, 'object-cover')} />
          ) : (
            <img src={url} alt="" draggable={false} className={cn(layer, 'object-cover')} />
          ))}
      </span>
    </span>
  );
}

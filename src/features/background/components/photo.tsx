import { cn } from 'cn';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';

import { restoreBackground } from '@/features/background/api/background-loader';
import {
  overlayStyle,
  videoFilter,
  type FilterSettings,
} from '@/features/background/media/filters';
import { backgroundState, type BackgroundData } from '@/features/background/state';

const STAGE_WIDTH = 860;

const layer = 'absolute inset-0 size-full';

const paintOf = (style?: string) => style?.replace(/^background:\s*/, '').replace(/;$/, '');

function useShownBackground() {
  const type = useSetting('background.type');
  const colour = useSetting('background.colour');
  const current = useStore(backgroundState, (state) => state.current);

  const [data, setData] = useState<BackgroundData | null>(current?.url ? current : null);

  useEffect(() => {
    let mounted = true;

    restoreBackground()
      .then((next) => mounted && setData(next))
      .catch((error: unknown) => console.error('Failed to load the background preview:', error));

    return () => {
      mounted = false;
    };
  }, [current]);

  return type === 'colour' ? { style: colour } : { ...data, style: paintOf(data?.style) };
}

export function Photo({ filters }: { filters?: FilterSettings }) {
  const { url, video, style }: BackgroundData = useShownBackground();

  const saved = {
    blur: useSetting('background.blur'),
    brightness: useSetting('background.brightness'),
    filter: useSetting('background.filter'),
    amount: useSetting('background.filterAmount'),
  };

  const shown = filters ?? saved;
  const scaled = {
    ...shown,
    blur: shown.blur * Math.min(1, STAGE_WIDTH / window.innerWidth),
  };

  if (url && video) {
    return (
      <video
        aria-hidden
        muted
        preload="metadata"
        src={url}
        className={cn(layer, 'object-cover')}
        style={{ filter: videoFilter(scaled) }}
      />
    );
  }

  return (
    <span aria-hidden className={cn(layer, 'block bg-[#2e2e2e]')} style={{ background: style }}>
      {url && <img src={url} alt="" draggable={false} className={cn(layer, 'object-cover')} />}
      <span className={cn(layer, 'block')} style={overlayStyle(scaled)} />
    </span>
  );
}

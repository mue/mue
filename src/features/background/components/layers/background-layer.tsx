import { cn } from 'cn';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useSetting } from '@/lib/settings';

import type { PhotoInfo } from '@/features/background/api/shown/photo-info';
import { useVideoPlayback } from '@/features/background/hooks/use-video-playback';
import { backdropOf } from '@/features/background/media/look/placeholder';
import type { MovingSpeed } from '@/features/background/settings';

const DRIFT: Record<MovingSpeed, string> = { slow: '40s', medium: '20s', fast: '8s' };

export type Layer = {
  key: number;
  fade: number;
  image?: string;
  paint?: string;
  video?: string;
  placeholder?: boolean;
  info?: PhotoInfo;
};

type Props = {
  layer: Layer;
  top: boolean;
  onSettled: (key: number) => void;
};

export function BackgroundLayer({ layer, top, onSettled }: Props) {
  const fit = useSetting('background.fit') === 'fit';

  const moving = useSetting('background.moving');
  const speed = useSetting('background.movingSpeed');

  const [ready, setReady] = useState(!layer.video);
  const [settled, setSettled] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const playback = useVideoPlayback(video);

  const { key, fade, info } = layer;
  const whole = fit && !layer.placeholder && !layer.paint;
  const backdrop = useMemo(() => (whole ? backdropOf(info) : undefined), [whole, info]);

  const className = cn(
    'absolute inset-0 size-full',
    !ready && 'opacity-0',
    ready && fade > 0 && !settled && 'page-fade',
  );

  const timing = { animationDuration: `${fade}ms` };

  useEffect(() => {
    if (!ready) {
      return;
    }

    const timer = setTimeout(() => {
      setSettled(true);
      onSettled(key);
    }, fade);

    return () => clearTimeout(timer);
  }, [ready, key, fade, onSettled]);

  if (layer.video) {
    return (
      <video
        id={top ? 'backgroundVideo' : undefined}
        ref={video}
        src={layer.video}
        className={cn(className, whole ? 'object-contain' : 'object-cover')}
        style={{ ...backdrop, ...timing }}
        {...playback}
        preload="auto"
        playsInline
        onLoadedData={() => setReady(true)}
        onError={() => setReady(true)}
      />
    );
  }

  if (moving && layer.paint?.includes('gradient(')) {
    return (
      <div
        id={top && !layer.placeholder ? 'backgroundImage' : undefined}
        className={cn(className, 'overflow-hidden')}
        style={timing}
      >
        <div
          className="drifting absolute -inset-1/2"
          style={{ background: layer.paint, animationDuration: DRIFT[speed] }}
        />
      </div>
    );
  }

  if (whole && layer.image) {
    return (
      <div className={className} style={{ ...backdrop, ...timing }}>
        <div
          id={top ? 'backgroundImage' : undefined}
          className="absolute inset-0 bg-contain bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${JSON.stringify(layer.image)})` }}
        />
      </div>
    );
  }

  return (
    <div
      id={top && !layer.placeholder ? 'backgroundImage' : undefined}
      className={cn(className, 'bg-black bg-cover bg-center bg-no-repeat')}
      style={{
        ...timing,
        ...(layer.image
          ? { backgroundImage: `url(${JSON.stringify(layer.image)})` }
          : { background: layer.paint }),
      }}
    />
  );
}

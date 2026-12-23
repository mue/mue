import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { isDue } from '@/lib/frequency-manager';
import { getSetting, useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import {
  loadBackground,
  restoreBackground,
  shouldReplaceOnOpen,
  type BackgroundData,
} from '@/features/background/api/background-loader';
import { BackgroundImage } from '@/features/background/components/background-image';
import { overlayStyle, videoFilter } from '@/features/background/media/filters';
import { showImage } from '@/features/background/media/transition';
import { backgroundState } from '@/features/background/state';

const due = () => isDue(getSetting('background.frequency'), backgroundState.getState().startTime);

export default function Background() {
  const enabled = useSetting('background.enabled');
  const type = useSetting('background.type');
  const colour = useSetting('background.colour');
  const frequency = useSetting('background.frequency');
  const exclude = useSetting('background.exclude');
  const transition = useSetting('background.transition');
  const muted = useSetting('background.videoMute');
  const loop = useSetting('background.videoLoop');

  const [data, setData] = useState<BackgroundData>({ photoInfo: { hidden: false } });
  const [ready, setReady] = useState(false);
  const loading = useRef(false);
  const image = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  if (!ready && (data.url || data.style)) {
    setReady(true);
  }

  const filters = {
    blur: useSetting('background.blur'),
    brightness: useSetting('background.brightness'),
    filter: useSetting('background.filter'),
    amount: useSetting('background.filterAmount'),
  };

  const load = useCallback(async () => {
    if (loading.current) {
      return;
    }

    loading.current = true;

    try {
      const next = await loadBackground();

      if (next) {
        setData(next);
      }
    } catch (error) {
      console.error('Failed to load background:', error);
    } finally {
      loading.current = false;
    }
  }, []);

  const refresh = useCallback(() => {
    setData({ photoInfo: { hidden: true } });
    load();
  }, [load]);

  useFrequencyInterval(frequency, due, load);

  useEffect(() => {
    void (async () => {
      const cached = shouldReplaceOnOpen() ? null : await restoreBackground();

      if (cached) {
        setData(cached);
      } else {
        await load();
      }
    })();
  }, [load]);

  const latest = useRef(data);

  useEffect(() => {
    latest.current = data;
  });

  useEffect(() => {
    return uiStore.subscribe(({ backgroundRequest }, previous) => {
      if (backgroundRequest !== previous.backgroundRequest) {
        refresh();
      }
    });
  }, [refresh]);

  const settingsSeen = useRef(false);

  useEffect(() => {
    if (!settingsSeen.current) {
      settingsSeen.current = true;
      return;
    }

    const current = latest.current;

    if (!enabled) {
      return;
    }

    const excluded = [current.photoInfo?.pun, current.photoInfo?.url].some(
      (key) => typeof key === 'string' && exclude.includes(key),
    );

    const waiting = type === 'photo_pack' && backgroundState.getState().waitingPack !== null;

    if (excluded || (type !== current.type && current.type !== 'api' && !waiting)) {
      refresh();
    } else if (type === 'colour' && current.style !== `background: ${colour}`) {
      load();
    }
  }, [enabled, type, colour, exclude, refresh, load]);

  useLayoutEffect(() => {
    if (data.video || !image.current || !overlay.current) {
      return;
    }

    if (data.style && !data.url) {
      image.current.setAttribute('style', data.style);
      return;
    }

    if (!data.url) {
      return;
    }

    let current = true;
    let blob: string | null = null;
    const animate = transition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    showImage(
      image.current,
      overlay.current,
      data.url,
      data.photoInfo,
      animate,
      () => current,
    ).then((url) => {
      blob = url;
    });

    return () => {
      current = false;

      if (blob) {
        URL.revokeObjectURL(blob);
      }
    };
  }, [data.url, data.style, data.video, data.photoInfo, transition]);

  return (
    <>
      {data.video ? (
        <video
          id="backgroundVideo"
          className="fixed right-0 bottom-0 min-h-full min-w-full"
          autoPlay
          muted={muted}
          loop={loop}
          style={{ WebkitFilter: videoFilter(filters), display: enabled ? undefined : 'none' }}
        >
          <source src={data.url} />
        </video>
      ) : (
        <>
          <BackgroundImage ref={image} hidden={!enabled} ready={ready} photoInfo={data.photoInfo} />

          <div
            id="backgroundOverlay"
            ref={overlay}
            className="pointer-events-none fixed top-0 left-0 -z-1 h-screen w-full bg-cover! bg-fixed! bg-center! bg-no-repeat! transition-opacity duration-700 ease-out"
          />
        </>
      )}

      <div
        id="backgroundFilterOverlay"
        className="pointer-events-none fixed top-0 left-0 z-0 h-screen w-full transition-[backdrop-filter,background-color] duration-300 ease-in-out"
        style={overlayStyle(filters)}
      />
    </>
  );
}

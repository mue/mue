import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrequencyInterval } from 'hooks/useFrequencyInterval';
import { useSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import { resetStartTime, shouldUpdateByFrequency } from 'utils/frequencyManager';
import { getBackgroundData } from './api/backgroundLoader';
import { overlayStyle, videoFilter } from './api/filters';
import { showImage, type PhotoInfo } from './api/transition';
import { BackgroundImage } from './components/BackgroundImage';

export type BackgroundData = {
  url?: string;
  style?: string;
  type?: string;
  currentAPI?: string;
  video?: boolean;
  photoInfo?: PhotoInfo;
};

const REFRESH_EVENTS = ['marketplacebackgrounduninstall', 'backgroundwelcome', 'backgroundrefresh'];

function readCache(key: string): BackgroundData | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export default function Background() {
  const [data, setData] = useState<BackgroundData>({ photoInfo: { hidden: false } });
  const loading = useRef(false);
  const image = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const enabled = useSetting('background');
  const type = useSetting('backgroundType');
  const api = useSetting('backgroundAPI');
  const exclude = useSetting('backgroundExclude') as string[];
  const transition = useSetting('bgtransition');
  const muted = useSetting('backgroundVideoMute');
  const loop = useSetting('backgroundVideoLoop');
  const filters = {
    blur: useSetting('blur'),
    brightness: useSetting('brightness'),
    filter: useSetting('backgroundFilter'),
    amount: useSetting('backgroundFilterAmount'),
  };

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const welcome = localStorage.getItem('welcomeTab') && readCache('welcomeImage');
      if (welcome) return setData(welcome);
      const next = await getBackgroundData();
      if (next) {
        setData(next);
        resetStartTime('background');
      }
    } catch (error) {
      console.error('Failed to load background:', error);
    } finally {
      loading.current = false;
    }
  }, []);

  const refresh = useCallback(() => {
    resetStartTime('background');
    setData({ photoInfo: { hidden: true } });
    load();
  }, [load]);

  useFrequencyInterval('background', load);

  useEffect(() => {
    const cached = !shouldUpdateByFrequency('background') && readCache('currentBackground');
    if (cached) setData(cached);
    else load();
  }, [load]);

  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  });

  useEffect(() => {
    const handle = (event: string) => {
      if (event === 'welcomeLanguage') {
        localStorage.setItem('welcomeImage', JSON.stringify(latest.current));
      } else if (REFRESH_EVENTS.includes(event)) {
        refresh();
      }
    };
    EventBus.on('refresh', handle);
    return () => EventBus.off('refresh', handle);
  }, [refresh]);

  const settingsSeen = useRef(false);
  useEffect(() => {
    if (!settingsSeen.current) {
      settingsSeen.current = true;
      return;
    }
    const current = latest.current;
    if (!enabled) return;
    const stale =
      type !== current.type ||
      (current.type === 'api' && api !== current.currentAPI) ||
      Boolean(current.photoInfo?.pun && exclude.includes(current.photoInfo.pun));
    if (stale) refresh();
  }, [enabled, type, api, exclude, refresh]);

  useEffect(() => {
    if (data.video || !image.current || !overlay.current) return;
    if (data.style && !data.url) {
      image.current.setAttribute('style', data.style);
      return;
    }
    if (!data.url) return;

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
      if (blob) URL.revokeObjectURL(blob);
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
          <BackgroundImage
            ref={image}
            hidden={!enabled}
            photoInfo={data.photoInfo}
            currentAPI={data.currentAPI}
            url={data.url}
          />
          <div
            id="backgroundOverlay"
            ref={overlay}
            className="pointer-events-none fixed top-0 left-0 -z-1 h-screen w-full bg-cover! bg-fixed! bg-center! bg-no-repeat! transition-opacity duration-1200 ease-in-out"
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

export { Background };

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { getSetting, settingsStore, useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { followMatch } from '@/features/background/api/match/photo-match';
import {
  isBackgroundDue,
  loadBackground,
  restoreBackground,
  shouldReplaceOnOpen,
  type BackgroundData,
} from '@/features/background/api/shown/background-loader';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import {
  BackgroundLayer,
  type Layer,
} from '@/features/background/components/layers/background-layer';
import { FilterOverlay } from '@/features/background/components/layers/filter-overlay';
import { NoImages } from '@/features/background/components/layers/no-images';
import PhotoInformation from '@/features/background/components/photo-info/photo-information';
import { paintOf } from '@/features/background/media/look/paint';
import { placeholderOf } from '@/features/background/media/look/placeholder';
import { prepareImage } from '@/features/background/media/look/transition';
import { backgroundState, shownBackground } from '@/features/background/state';

const PLACEHOLDER_DELAY = 400;

type Paint = Omit<Layer, 'key' | 'fade'>;

export default function Background() {
  const type = useSetting('background.type');
  const frequency = useSetting('background.frequency');
  const data = useStore(shownBackground, (state) => state.data);

  const [layers, setLayers] = useState<Layer[]>([]);
  const request = useRef<AbortController>(null);
  const layerCount = useRef(0);
  const blobs = useRef<string[]>([]);

  const push = useCallback((paint: Paint, replace = false) => {
    layerCount.current += 1;

    const layer = { ...paint, key: layerCount.current, fade: getSetting('background.transition') };

    setLayers((current) => {
      const top = current.at(-1);

      return replace && top?.paint
        ? [...current.slice(0, -1), { ...top, ...paint }]
        : [...current, layer];
    });
  }, []);

  const settle = useCallback((key: number) => {
    setLayers((current) => {
      const index = current.findIndex((layer) => layer.key === key);

      return index > 0 ? current.slice(index) : current;
    });
  }, []);

  const show = useCallback(
    async (data: BackgroundData | null, signal: AbortSignal, replace = false) => {
      if (signal.aborted) {
        return false;
      }

      if (data?.url && !data.video) {
        const showPlaceholder = () => {
          const placeholder = placeholderOf(data.photoInfo);

          if (placeholder && !signal.aborted) {
            push({ ...placeholder, placeholder: true });
            shownBackground.setState({
              data:
                'image' in placeholder ? { url: placeholder.image } : { style: placeholder.paint },
            });
          }
        };

        const timer = setTimeout(showPlaceholder, layerCount.current ? PLACEHOLDER_DELAY : 0);
        const image = await prepareImage(data.url, signal).finally(() => clearTimeout(timer));

        if (signal.aborted) {
          return false;
        }

        push({ image, info: data.photoInfo });
      } else if (data?.url) {
        push({ video: data.url, info: data.photoInfo });
      } else {
        push({ paint: paintOf(data?.style) ?? '#000' }, replace);
      }

      shownBackground.setState({ data });
      return true;
    },
    [push],
  );

  const run = useCallback(
    async ({ restore = false, replace = false } = {}) => {
      request.current?.abort();

      const controller = new AbortController();
      const { signal } = controller;

      request.current = controller;

      try {
        const cached = restore && !shouldReplaceOnOpen() ? await restoreBackground() : null;

        if (cached) {
          await show(cached, signal);
        } else {
          await loadBackground((data) => show(data, signal, replace));
        }
      } catch (error) {
        if (!signal.aborted) {
          console.error('Failed to load background:', error);
        }
      }
    },
    [show],
  );

  const load = useCallback(() => void run(), [run]);

  useFrequencyInterval(frequency, isBackgroundDue, load);

  useEffect(() => {
    void run({ restore: true });

    return () => request.current?.abort();
  }, [run]);

  useEffect(() => followMatch(() => void run({ restore: true })), [run]);

  useEffect(() => {
    return uiStore.subscribe(({ backgroundRequest }, previous) => {
      if (backgroundRequest !== previous.backgroundRequest) {
        load();
      }
    });
  }, [load]);

  useEffect(() => {
    return settingsStore.subscribe(({ background }, { background: previous }) => {
      const { current, favourite, waitingPack } = backgroundState.getState();

      if (background === previous || favourite) {
        return;
      }

      if (waitingPack && background.type !== previous.type) {
        if (background.type === 'photo_pack') {
          return;
        }

        backgroundState.setState({ waitingPack: null });

        if (background.type === current?.source) {
          return;
        }
      }

      const info = shownBackground.getState().data?.photoInfo;
      const excluded = info !== undefined && isHidden(info, background.exclude);

      if (background.type !== previous.type) {
        load();
      } else if (background.type === 'colour' && background.colour !== previous.colour) {
        void run({ replace: true });
      } else if (background.exclude !== previous.exclude && excluded) {
        load();
      }
    });
  }, [load, run]);

  useEffect(() => {
    const used = layers.flatMap(({ image, video }) => {
      return [image, video].filter((url) => url?.startsWith('blob:')) as string[];
    });

    blobs.current.filter((url) => !used.includes(url)).forEach((url) => URL.revokeObjectURL(url));
    blobs.current = used;
  }, [layers]);

  useEffect(() => {
    return () => {
      const shown = shownBackground.getState().data?.url;

      blobs.current
        .filter((url) => url !== shown)
        .forEach((url) => {
          URL.revokeObjectURL(url);
        });
    };
  }, []);

  return (
    <>
      <div className="fixed inset-0 -z-2 overflow-hidden">
        {layers.map((layer, index) => (
          <BackgroundLayer
            key={layer.key}
            layer={layer}
            top={index === layers.length - 1}
            onSettled={settle}
          />
        ))}
      </div>

      {type === 'custom' && data === null && <NoImages />}
      {data?.photoInfo?.credit && <PhotoInformation info={data.photoInfo} />}

      <FilterOverlay />
    </>
  );
}

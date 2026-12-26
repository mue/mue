import { useCallback, useEffect, useRef, useState } from 'react';

import { getSetting } from '@/lib/settings';

import type { Layer } from '@/features/background/components/layers/background-layer';
import { prepareImage } from '@/features/background/media/files/prepare-image';
import { paintOf } from '@/features/background/media/look/paint';
import { placeholderOf } from '@/features/background/media/look/placeholder';
import { shownBackground, type BackgroundData } from '@/features/background/state';

const PLACEHOLDER_DELAY = 400;

type Paint = Omit<Layer, 'key' | 'fade'>;

export function useLayers() {
  const [layers, setLayers] = useState<Layer[]>([]);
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

  return { layers, settle, show };
}

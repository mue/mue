import { useEffect, useRef, useState } from 'react';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting } from '@/lib/settings';

import { mapColours } from '@/features/background/api/map/colours';
import { drawMap } from '@/features/background/api/map/draw-map';
import { buildScene } from '@/features/background/api/map/scene';
import { tilesFor } from '@/features/background/api/map/view';
import { mapContainer } from '@/features/background/components/photo-info/map-classes';
import { useCanvasSize } from '@/features/background/hooks/use-canvas-size';
import { useMapTiles } from '@/features/background/hooks/use-map-tiles';
import { shadeOf } from '@/features/settings/api/theme/theme';

type Theme = 'light' | 'dark';
type Props = { latitude: number; longitude: number };

const credits = [
  ['https://openfreemap.org', '© OpenFreeMap'],
  ['https://www.openmaptiles.org/', '© OpenMapTiles'],
  ['https://www.openstreetmap.org/about/', '© OpenStreetMap'],
] as const;

const resolveTheme = (): Theme => shadeOf(getSetting('app'));

function useResolvedTheme() {
  const [theme, setTheme] = useState(resolveTheme);

  useEffect(() => {
    const update = () => setTheme(resolveTheme());

    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const mediaChange = () => getSetting('app.theme') === 'auto' && update();

    media.addEventListener('change', mediaChange);
    const observer = new MutationObserver(update);

    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => {
      media.removeEventListener('change', mediaChange);
      observer.disconnect();
    };
  }, []);

  return theme;
}

function LocationMap({ latitude, longitude }: Props) {
  const t = useT();
  const crosshair = useSetting('background.mapCrosshair');
  const accent = useSetting('app.accent');
  const palette = useSetting('app.palette');
  const theme = useResolvedTheme();

  const container = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const size = useCanvasSize(container);
  const places = size ? tilesFor({ latitude, longitude, ...size }) : [];
  const tiles = useMapTiles(places);

  const scene = tiles && buildScene(tiles.map((tile, index) => ({ ...places[index]!, tile })));

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');

    if (!element || !context || !size || !scene) {
      return;
    }

    const draw = () => {
      const { width, height, ratio } = size;

      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.scale(ratio, ratio);

      drawMap(context, {
        scene,
        colours: mapColours(element),
        font: getComputedStyle(element).fontFamily,
        width,
        height,
      });
    };

    const frame = requestAnimationFrame(draw);

    document.fonts.addEventListener('loadingdone', draw);

    return () => {
      cancelAnimationFrame(frame);
      document.fonts.removeEventListener('loadingdone', draw);
    };
  }, [scene, size, theme, accent, palette]);

  return (
    <div className="relative w-full">
      <a
        href={`${OPENSTREETMAP_URL}/?mlat=${latitude}&mlon=${longitude}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('common.alt_text.location')}
        className="block"
      >
        <div
          ref={container}
          data-loaded={scene ? true : undefined}
          className={mapContainer(crosshair)}
        >
          <canvas ref={canvas} aria-hidden className="block size-full" />

          {!crosshair && (
            <span className="pointer-events-none absolute top-1/2 left-1/2 size-3 -translate-1/2 rounded-full border-2 border-solid border-white/95 bg-(--brand) shadow-[0_0_0_2px_rgb(0_0_0/20%)]" />
          )}
        </div>
      </a>

      <div className="absolute right-1.5 bottom-1.5 flex gap-1.5 rounded-[6px] bg-glass px-1.5 py-0.5 text-[9px] [&_a]:text-glass-muted [&_a]:no-underline [&_a:hover]:underline">
        {credits.map(([href, label]) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ))}
      </div>
    </div>
  );
}

export default LocationMap;

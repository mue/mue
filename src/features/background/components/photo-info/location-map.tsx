import { Map as MapView, Marker, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef, useState } from 'react';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting } from '@/lib/settings';

import { mapContainer } from '@/features/background/components/photo-info/map-classes';
import { mapColours, paintMap } from '@/features/background/components/photo-info/map-look';
import { shadeOf } from '@/features/settings/api/theme/theme';

import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

type Theme = 'light' | 'dark';
type Props = { latitude: number; longitude: number };

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';
const STANDARD_ZOOM = 9;

const credits = [
  ['https://openfreemap.org', '© OpenFreeMap'],
  ['https://www.openmaptiles.org/', '© OpenMapTiles'],
  ['https://www.openstreetmap.org/about/', '© OpenStreetMap'],
] as const;

const resolveTheme = (): Theme => shadeOf(getSetting('app'));

function createMarker() {
  const marker = document.createElement('div');

  Object.assign(marker.style, {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    borderStyle: 'solid',
    borderWidth: '2px',
    boxShadow: '0 0 0 2px rgba(0, 0, 0, 0.2)',
    backgroundColor: 'var(--brand)',
    borderColor: 'rgba(255, 255, 255, 0.95)',
  });

  return marker;
}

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
  const shown = useRef<MapView>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!container.current) {
      return;
    }

    const map = new MapView({
      container: container.current,
      style: MAP_STYLE,
      center: [longitude, latitude],
      zoom: STANDARD_ZOOM,
      interactive: false,
      attributionControl: false,
    });

    setLoaded(false);

    map.once('load', () => {
      paintMap(map, mapColours(container.current ?? document.body));
      setLoaded(true);
    });

    new Marker({ element: createMarker(), anchor: 'center' })
      .setLngLat([longitude, latitude])
      .addTo(map);

    shown.current = map;

    return () => {
      shown.current = null;
      map.remove();
    };
  }, [latitude, longitude]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const map = shown.current;

      if (map?.isStyleLoaded() && container.current) {
        paintMap(map, mapColours(container.current));
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [theme, accent, palette, loaded]);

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
          data-loaded={loaded || undefined}
          className={mapContainer(crosshair)}
        />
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

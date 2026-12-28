import { useQuery } from '@tanstack/react-query';
import { Map as MapView, Marker, setWorkerUrl, type LngLatBoundsLike } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef, useState } from 'react';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { getSetting, useSetting } from '@/lib/settings';

import { mapContainer, mapSection } from '@/features/background/components/photo-info/map-classes';
import { mapColours, paintMap } from '@/features/background/components/photo-info/map-look';
import { shadeOf } from '@/features/settings/api/theme/theme';

import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

type Theme = 'light' | 'dark';
type NominatimResult = { address?: { country_code?: string }; boundingbox?: unknown };
type Props = { latitude: number; longitude: number; compact?: boolean };

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';
const STANDARD_ZOOM = 9;
const COMPACT_ZOOM = 1.2;
const COUNTRY_ZOOM_PADDING = 5;
const countryBounds = new Map<string, LngLatBoundsLike>();

const credits = [
  ['https://openfreemap.org', '© OpenFreeMap'],
  ['https://www.openmaptiles.org/', '© OpenMapTiles'],
  ['https://www.openstreetmap.org/about/', '© OpenStreetMap'],
] as const;

const resolveTheme = (): Theme => shadeOf(getSetting('app'));

function createMarker(theme: Theme, compact: boolean) {
  const marker = document.createElement('div');

  Object.assign(marker.style, {
    width: compact ? '8px' : '12px',
    height: compact ? '8px' : '12px',
    borderRadius: '50%',
    borderStyle: 'solid',
    borderWidth: compact ? '1.5px' : '2px',
    boxShadow: compact ? '0 0 0 1px rgba(0, 0, 0, 0.2)' : '0 0 0 2px rgba(0, 0, 0, 0.2)',
    opacity: compact && theme === 'light' ? '0.82' : '1',
    backgroundColor: 'var(--brand)',
    borderColor: 'rgba(255, 255, 255, 0.95)',
  });

  return marker;
}

function hideLabels(map: MapView) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type === 'symbol') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }
  }
}

function parseBoundingBox(box: unknown): LngLatBoundsLike | null {
  if (!Array.isArray(box) || box.length !== 4) {
    return null;
  }

  const [south, north, west, east] = box.map(Number) as [number, number, number, number];

  if ([south, north, west, east].some(Number.isNaN)) {
    return null;
  }

  return [
    [west, south],
    [east, north],
  ];
}

async function fetchCountryBounds(latitude: number, longitude: number, signal: AbortSignal) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');

  url.search = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '3',
    addressdetails: '1',
  }).toString();

  const data = await fetchJSON<NominatimResult>(url.toString(), {
    signal,
    headers: { Accept: 'application/json' },
  });

  const country: string | undefined = data?.address?.country_code?.toUpperCase();

  if (country && countryBounds.has(country)) {
    return countryBounds.get(country) ?? null;
  }

  const bounds = parseBoundingBox(data?.boundingbox);

  if (country && bounds) {
    countryBounds.set(country, bounds);
  }

  return bounds;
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

function useCountryBounds(compact: boolean, latitude: number, longitude: number) {
  const { data } = useQuery({
    queryKey: ['country-bounds', latitude, longitude],
    queryFn: ({ signal }) => fetchCountryBounds(latitude, longitude, signal),
    enabled: compact,
    staleTime: Infinity,
  });

  return compact ? (data ?? null) : null;
}

function LocationMap({ latitude, longitude, compact = false }: Props) {
  const t = useT();
  const crosshair = useSetting('background.mapCrosshair');
  const accent = useSetting('app.accent');
  const palette = useSetting('app.palette');
  const theme = useResolvedTheme();
  const bounds = useCountryBounds(compact, latitude, longitude);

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
      zoom: compact ? COMPACT_ZOOM : STANDARD_ZOOM,
      interactive: false,
      attributionControl: false,
    });

    setLoaded(false);

    map.once('load', () => {
      paintMap(map, mapColours(container.current ?? document.body));

      if (compact) {
        hideLabels(map);
      }

      setLoaded(true);
    });

    new Marker({ element: createMarker(theme, compact), anchor: 'center' })
      .setLngLat([longitude, latitude])
      .addTo(map);

    shown.current = map;

    return () => {
      shown.current = null;
      map.remove();
    };
  }, [compact, latitude, longitude, theme]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const map = shown.current;

      if (map?.isStyleLoaded() && container.current) {
        paintMap(map, mapColours(container.current));
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [theme, accent, palette, loaded]);

  useEffect(() => {
    const map = shown.current;

    if (!map || !bounds) {
      return;
    }

    const camera = map.cameraForBounds(bounds, { padding: COUNTRY_ZOOM_PADDING, maxZoom: 3.2 });

    if (typeof camera?.zoom === 'number') {
      map.jumpTo({ center: [longitude, latitude], zoom: camera.zoom });
    }
  }, [bounds, latitude, longitude, theme]);

  return (
    <div className={mapSection(compact)}>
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
          className={mapContainer(compact, crosshair)}
        />
      </a>

      {!compact && (
        <div className="absolute right-1.5 bottom-1.5 flex gap-1.5 rounded-[6px] bg-glass px-1.5 py-0.5 text-[9px] [&_a]:text-glass-muted [&_a]:no-underline [&_a:hover]:underline">
          {credits.map(([href, label]) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default LocationMap;

import { useQuery } from '@tanstack/react-query';
import maplibregl, { type LngLatBoundsLike } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { getSetting } from '@/lib/settings';

import { mapContainer, mapSection } from '@/features/background/components/map-classes';

import 'maplibre-gl/dist/maplibre-gl.css';

type Theme = 'light' | 'dark';
type NominatimResult = { address?: { country_code?: string }; boundingbox?: unknown };
type Props = { latitude: number; longitude: number; compact?: boolean; crosshair?: boolean };

const MAP_STYLES: Record<Theme, string> = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
};

const MARKER_COLOURS: Record<Theme, string> = { light: '#555555', dark: '#2d3e5f' };
const STANDARD_ZOOM = 9;
const COMPACT_ZOOM = 1.2;
const COUNTRY_ZOOM_PADDING = 5;
const countryBounds = new Map<string, LngLatBoundsLike>();

const credits = [
  ['https://openfreemap.org', '© OpenFreeMap'],
  ['https://www.openmaptiles.org/', '© OpenMapTiles'],
  ['https://www.openstreetmap.org/about/', '© OpenStreetMap'],
] as const;

function resolveTheme(): Theme {
  const theme = getSetting('app.theme');

  if (theme === 'auto') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  return theme === 'dark' ? 'dark' : 'light';
}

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
    backgroundColor: MARKER_COLOURS[theme],
    borderColor: 'rgba(255, 255, 255, 0.95)',
  });

  return marker;
}

function hideLabels(map: maplibregl.Map) {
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

function LocationMap({ latitude, longitude, compact = false, crosshair = false }: Props) {
  const t = useT();
  const theme = useResolvedTheme();
  const bounds = useCountryBounds(compact, latitude, longitude);

  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) {
      return;
    }

    const center: [number, number] = [longitude, latitude];
    const zoom = compact ? COMPACT_ZOOM : STANDARD_ZOOM;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLES[theme],
      center,
      zoom,
      interactive: false,
      attributionControl: false,
    });

    map.once('load', () => {
      if (compact) {
        hideLabels(map);
      }

      const camera =
        compact && bounds
          ? map.cameraForBounds(bounds, { padding: COUNTRY_ZOOM_PADDING, maxZoom: 3.2 })
          : undefined;

      map.jumpTo({ center, zoom: typeof camera?.zoom === 'number' ? camera.zoom : zoom });
    });

    if (!crosshair) {
      new maplibregl.Marker({ element: createMarker(theme, compact), anchor: 'center' })
        .setLngLat(center)
        .addTo(map);
    }

    return () => map.remove();
  }, [compact, bounds, crosshair, latitude, longitude, theme]);

  return (
    <div className={mapSection(compact)}>
      <a
        href={`${OPENSTREETMAP_URL}/?mlat=${latitude}&mlon=${longitude}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        <div
          ref={container}
          className={mapContainer(compact, crosshair)}
          aria-label={t('common.alt_text.location')}
        />
      </a>

      {!compact && (
        <div className="mt-2 flex flex-wrap gap-[5px] text-[0.75em] [&_a]:text-glass-muted [&_a]:no-underline [&_a:hover]:underline">
          {credits.map(([href, label], index) => (
            <span key={href} className="contents">
              {index > 0 && ' • '}

              <a href={href} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default LocationMap;

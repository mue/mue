import maplibregl, { type LngLatBoundsLike } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { cn } from 'cn';
import variables from 'config/variables';
import { useT } from 'contexts';
import './locationMap.scss';

type Theme = 'light' | 'dark';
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
  const theme = localStorage.getItem('theme') || 'auto';
  if (theme === 'auto') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme === 'dark' ? 'dark' : 'light';
}

function createMarker(theme: Theme, compact: boolean) {
  const marker = document.createElement('div');
  marker.className = cn('location-map-marker', compact && 'location-map-marker--compact');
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
    if (layer.type === 'symbol') map.setLayoutProperty(layer.id, 'visibility', 'none');
  }
}

function parseBoundingBox(box: unknown): LngLatBoundsLike | null {
  if (!Array.isArray(box) || box.length !== 4) return null;
  const [south, north, west, east] = box.map(Number) as [number, number, number, number];
  if ([south, north, west, east].some(Number.isNaN)) return null;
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

  const response = await fetch(url.toString(), { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) return null;

  const data = await response.json();
  const country: string | undefined = data?.address?.country_code?.toUpperCase();
  if (country && countryBounds.has(country)) return countryBounds.get(country) ?? null;

  const bounds = parseBoundingBox(data?.boundingbox);
  if (country && bounds) countryBounds.set(country, bounds);
  return bounds;
}

function useResolvedTheme() {
  const [theme, setTheme] = useState(resolveTheme);

  useEffect(() => {
    const update = () => setTheme(resolveTheme());
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const mediaChange = () => localStorage.getItem('theme') === 'auto' && update();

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
  const [bounds, setBounds] = useState<LngLatBoundsLike | null>(null);

  useEffect(() => {
    if (!compact) return;
    const controller = new AbortController();
    fetchCountryBounds(latitude, longitude, controller.signal)
      .then((result) => !controller.signal.aborted && setBounds(result))
      .catch(() => !controller.signal.aborted && setBounds(null));
    return () => controller.abort();
  }, [compact, latitude, longitude]);

  return compact ? bounds : null;
}

export function LocationMap({ latitude, longitude, compact = false, crosshair = false }: Props) {
  const t = useT();
  const container = useRef<HTMLDivElement>(null);
  const theme = useResolvedTheme();
  const bounds = useCountryBounds(compact, latitude, longitude);

  useEffect(() => {
    if (!container.current) return;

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
      if (compact) hideLabels(map);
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
    <div className={cn('location-map-section', compact && 'location-map-section--compact')}>
      <a
        href={`${variables.constants.OPENSTREETMAP_URL}/?mlat=${latitude}&mlon=${longitude}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <div
          ref={container}
          className={cn(
            'location-map-container',
            compact && 'location-map-container--compact',
            crosshair && 'location-map-container--crosshair',
          )}
          aria-label={t('common.alt_text.location')}
        />
      </a>
      {!compact && (
        <div className="map-copyright">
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

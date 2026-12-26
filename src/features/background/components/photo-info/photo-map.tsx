import { cn } from 'cn';
import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { useSetting } from '@/lib/settings';

import type { PhotoInfo } from '@/features/background/api/shown/photo-info';
import { mapContainer, mapSection } from '@/features/background/components/photo-info/map-classes';
import { timing } from '@/features/background/components/photo-info/photo-look';

const LocationMap = lazy(() => import('@/features/background/components/photo-info/location-map'));

const thumbnail = cn(
  'me-3 w-[46px] shrink-0 overflow-hidden transition-[width,margin,opacity] photo-open:me-0 photo-open:w-0 photo-open:opacity-0',
  timing,
);

export function coordinatesOf(info: PhotoInfo) {
  const latitude = Number(info.latitude);
  const longitude = Number(info.longitude);

  const located =
    info.latitude != null &&
    info.longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  return located ? { latitude, longitude } : null;
}

type MapProps = { latitude: number; longitude: number; compact?: boolean; ready?: boolean };

export function PhotoMap({ latitude, longitude, compact = false, ready = true }: MapProps) {
  const shown = useSetting('background.photoMap');

  if (!shown) {
    return null;
  }

  const placeholder = (
    <div className={mapSection(compact)}>
      <div className={mapContainer(compact)} />
    </div>
  );

  const map = ready ? (
    <ErrorBoundary
      fallback={null}
      onError={(error) => console.warn('Could not show the map:', error)}
    >
      <Suspense fallback={placeholder}>
        <LocationMap latitude={latitude} longitude={longitude} compact={compact} />
      </Suspense>
    </ErrorBoundary>
  ) : (
    placeholder
  );

  return compact ? <div className={thumbnail}>{map}</div> : map;
}

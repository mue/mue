import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { useSetting } from '@/lib/settings';

import type { PhotoInfo } from '@/features/background/api/shown/photo-info';
import { mapContainer } from '@/features/background/components/photo-info/map-classes';

const LocationMap = lazy(() => import('@/features/background/components/photo-info/location-map'));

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

type MapProps = { latitude: number; longitude: number; ready?: boolean };

export function PhotoMap({ latitude, longitude, ready = true }: MapProps) {
  const shown = useSetting('background.photoMap');

  if (!shown) {
    return null;
  }

  const placeholder = (
    <div className="relative w-full">
      <div className={mapContainer()} />
    </div>
  );

  return ready ? (
    <ErrorBoundary
      fallback={null}
      onError={(error) => console.warn('Could not show the map:', error)}
    >
      <Suspense fallback={placeholder}>
        <LocationMap latitude={latitude} longitude={longitude} />
      </Suspense>
    </ErrorBoundary>
  ) : (
    placeholder
  );
}

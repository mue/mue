import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';
import { InfoIcon } from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useStore } from 'zustand';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';
import { setPhotoOpen, uiStore } from '@/lib/ui';

import { tidyDescription } from '@/features/background/api/credit/tidy-description';
import { mapContainer, mapSection } from '@/features/background/components/photo-info/map-classes';
import { Actions } from '@/features/background/components/photo-info/photo-actions';
import { Credit } from '@/features/background/components/photo-info/photo-credit';
import {
  linkTo,
  locationName,
  type Info,
} from '@/features/background/components/photo-info/photo-info';
import { PhotoMenu } from '@/features/background/components/photo-info/photo-menu';
import { Metadata } from '@/features/background/components/photo-info/photo-metadata';
import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { widgetVars } from '@/features/widgets/appearance';
import { ControlFrame } from '@/features/widgets/components/frame/control-frame';
import { usePageLook } from '@/features/widgets/components/frame/use-widget-look';

const LocationMap = lazy(() => import('@/features/background/components/photo-info/location-map'));

const shortPlace = (place: string) => {
  return place
    .split(',')
    .slice(-2)
    .map((part) => part.trim())
    .join(', ');
};

function textOf(info: Info) {
  const location = locationName(info.location);
  const place = location === 'N/A' ? '' : location;
  const description = tidyDescription(info.description);
  const title = shortPlace(place) || description || null;

  return { title, full: place || description, description };
}

const timing = 'delay-120 duration-450 ease-out-expo motion-reduce:transition-none';

const panel = cn(
  'invisible grid w-0 min-w-full grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,visibility] photo-open:visible photo-open:grid-rows-[1fr] photo-open:opacity-100',
  timing,
);

const thumbnail = cn(
  'me-3 w-[46px] shrink-0 overflow-hidden transition-[width,margin,opacity] photo-open:me-0 photo-open:w-0 photo-open:opacity-0',
  timing,
);

type MapProps = { latitude: number; longitude: number; compact?: boolean; ready?: boolean };

function PhotoMap({ latitude, longitude, compact = false, ready = true }: MapProps) {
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

function coordinatesOf(info: Info) {
  const latitude = Number(info.latitude);
  const longitude = Number(info.longitude);

  const located =
    info.latitude != null &&
    info.longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  return located ? { latitude, longitude } : null;
}

export function usePhotoLayout() {
  const layout = useSetting('photoInfo.layout');
  const legacy = useSetting('app.widgetStyle') === 'legacy';

  return legacy ? 'text' : layout;
}

export function usePhotoLook() {
  const page = usePageLook();
  const colour = useSetting('photoInfo.colour');
  const surface = useSetting('photoInfo.surface');
  const own = widgetVars({ colour, surface });

  return { ...page, ...own, ...(own.color && { '--page-text': own.color }) } as CSSProperties;
}

export const photoCard =
  'photoInformation glass z-99 flex max-w-[min(400px,var(--photo-room))] flex-col overflow-hidden page-fade';

export const photoZoom = (zoom: number) => {
  return {
    zoom: zoom / 100,
    '--photo-room': `calc((100vw - 32px) / ${zoom / 100})`,
  } as CSSProperties;
};

export function PhotoText({ info }: { info: Info }) {
  const zoom = useZoom('photoInfo.zoom');

  return (
    <div
      style={{ fontSize: `${1.36 * (zoom / 100)}em` }}
      className="photoInformation-legacy z-99 flex cursor-[initial] items-center gap-[15px] [font-weight:bolder] text-(--page-text,#fff) select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)] [&_a]:text-inherit [&_a]:no-underline [&_a:hover]:underline [&_svg]:text-[1.36em]"
    >
      <InfoIcon />

      <span className="title">
        <span id="credit" data-part="credit">
          <Credit info={info} />
        </span>
      </span>
    </div>
  );
}

type SummaryProps = {
  info: Info;
  coordinates?: ReturnType<typeof coordinatesOf>;
  opensDown?: boolean;
};

export function PhotoSummary({ info, coordinates, opensDown = false }: SummaryProps) {
  const titled = useSetting('photoInfo.title');
  const { title, full } = textOf(info);
  const text = titled && title;

  return (
    <div
      className={cn(
        'flex items-center border-0 border-solid border-transparent px-4 py-3 photo-open:border-glass-foreground/12',
        timing,
        'transition-[border-color]',
        opensDown ? 'border-b' : 'border-t',
      )}
    >
      {coordinates && <PhotoMap {...coordinates} compact />}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {text && (
          <Tooltip label={full}>
            <span
              data-part="title"
              className="title truncate text-[17px] leading-snug font-medium text-glass-foreground"
            >
              {text}
            </span>
          </Tooltip>
        )}

        <span
          data-part="credit"
          className="subtitle attribution text-[13px] leading-snug text-glass-muted"
          id="credit"
        >
          <Credit info={info} />
        </span>
      </div>
    </div>
  );
}

function PhotoInformation({ info }: { info: Info }) {
  const t = useT();
  const enabled = useSetting('background.photoInformation');
  const maximised = useStore(uiStore, (state) => state.maximised);
  const open = useStore(uiStore, (state) => state.photoOpen);

  const [sharing, setSharing] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  const layout = usePhotoLayout();
  const zoom = useZoom('photoInfo.zoom');
  const look = usePhotoLook();

  const opensDown = useSetting('widgets.controls.photo').anchor.startsWith('top');

  useEffect(() => {
    if (!open || sharing) {
      return;
    }

    const closeOutside = (event: Event) => {
      if (!card.current?.contains(event.target as Node)) {
        setPhotoOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open, sharing]);

  if (info.hidden === true || !info.credit || !enabled) {
    return null;
  }

  const coordinates = coordinatesOf(info);

  const { title, description } = textOf(info);
  const describes = description !== title || description.length > 40;

  const close = () => setSharing(false);

  const toggle = (event: PointerEvent<HTMLDivElement>) => {
    const pressed = event.target as Element;

    if (layout === 'card' && event.pointerType === 'touch' && !pressed.closest('a, button')) {
      setPhotoOpen(!open);
    }
  };

  return (
    <ControlFrame
      id="photo"
      open={open || sharing}
      look={look}
      className={cn(
        'photoInformationHolder group/photo z-10 flex flex-col-reverse',
        maximised && 'hidden',
      )}
    >
      <Modal open={sharing} onClose={close} title={t('quote.widget.share')}>
        <ShareModal
          data={linkTo(info) ?? ''}
          image={info.private ? info.url : getProxiedImageUrl(info.url)}
          modalClose={close}
        />
      </Modal>

      <PhotoMenu info={info} coordinates={coordinates} onShare={() => setSharing(true)}>
        {layout === 'text' ? (
          <PhotoText info={info} />
        ) : (
          <div
            ref={card}
            className={cn(
              photoCard,
              layout === 'card' && 'min-w-[min(320px,var(--photo-room))]',
              opensDown && 'flex-col-reverse',
            )}
            data-part="card"
            style={photoZoom(zoom)}
            onPointerEnter={() => setMapReady(true)}
            onPointerUp={toggle}
            onFocus={() => setMapReady(true)}
          >
            {layout === 'card' && (
              <div className={panel}>
                <div className="min-h-0 overflow-hidden">
                  {coordinates && <PhotoMap {...coordinates} ready={mapReady} />}

                  <div className="flex flex-col gap-3 p-4">
                    {description && describes && (
                      <p className="m-0 text-[13px] leading-normal text-glass-foreground">
                        {description}
                      </p>
                    )}

                    <Metadata info={info} title={title} />

                    <Actions info={info} onShare={() => setSharing(true)} />
                  </div>
                </div>
              </div>
            )}

            <PhotoSummary info={info} coordinates={coordinates} opensDown={opensDown} />
          </div>
        )}
      </PhotoMenu>
    </ControlFrame>
  );
}

export default PhotoInformation;

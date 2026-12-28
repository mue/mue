import { cn } from 'cn';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useStore } from 'zustand';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';
import { setPhotoOpen, uiStore } from '@/lib/ui';

import { linkTo, type PhotoInfo } from '@/features/background/api/shown/photo-info';
import { Actions } from '@/features/background/components/photo-info/photo-actions';
import {
  photoCard,
  photoZoom,
  timing,
  usePhotoLayout,
  usePhotoLook,
} from '@/features/background/components/photo-info/photo-look';
import { coordinatesOf, PhotoMap } from '@/features/background/components/photo-info/photo-map';
import { PhotoMenu } from '@/features/background/components/photo-info/photo-menu';
import { Metadata } from '@/features/background/components/photo-info/photo-metadata';
import {
  PhotoSummary,
  PhotoText,
  textOf,
} from '@/features/background/components/photo-info/photo-summary';
import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { ControlFrame } from '@/features/widgets/components/frame/control-frame';

const panel = cn(
  'invisible grid w-0 min-w-full grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,visibility] photo-open:visible photo-open:grid-rows-[1fr] photo-open:opacity-100',
  timing,
);

function PhotoInformation({ info }: { info: PhotoInfo }) {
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

  const details = (
    <>
      {coordinates && <PhotoMap {...coordinates} ready={mapReady} />}

      <div className="flex flex-col gap-3 p-4">
        {description && describes && (
          <p className="m-0 text-[13px] leading-normal text-glass-foreground">{description}</p>
        )}

        <Metadata info={info} title={title} />

        <Actions info={info} onShare={() => setSharing(true)} />
      </div>
    </>
  );

  const toggle = (event: PointerEvent<HTMLDivElement>) => {
    const pressed = event.target as Element;

    if (event.pointerType === 'touch' && !pressed.closest('a, button')) {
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
          <div
            className={cn('flex flex-col', opensDown && 'flex-col-reverse')}
            onPointerEnter={() => setMapReady(true)}
            onFocus={() => setMapReady(true)}
          >
            <div className={cn(panel, 'w-auto min-w-0')}>
              <div className="min-h-0 overflow-hidden">
                <div
                  ref={card}
                  className={cn(
                    photoCard,
                    'min-w-[min(320px,var(--photo-room))]',
                    opensDown ? 'mt-2' : 'mb-2',
                  )}
                  data-part="card"
                  style={photoZoom(zoom)}
                >
                  {details}
                </div>
              </div>
            </div>

            <div onPointerUp={toggle}>
              <PhotoText info={info} />
            </div>
          </div>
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
                <div className="min-h-0 overflow-hidden">{details}</div>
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

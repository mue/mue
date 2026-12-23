import { cn } from 'cn';
import { InfoIcon } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { ExcludeModal } from '@/features/background/components/exclude-modal';
import { mapContainer, mapSection } from '@/features/background/components/map-classes';
import { Actions } from '@/features/background/components/photo-actions';
import { Credit } from '@/features/background/components/photo-credit';
import type { Info } from '@/features/background/components/photo-info';
import { Metadata } from '@/features/background/components/photo-metadata';
import { ControlFrame } from '@/features/widgets/components/control-frame';

const LocationMap = lazy(() => import('@/features/background/components/location-map'));

function primaryText(info: Info) {
  if (info.description) {
    return info.description.length > 50
      ? `${info.description.substring(0, 50)}...`
      : info.description;
  }

  if (typeof info.location === 'string') {
    return info.location.split(',').slice(-2).join(', ').trim();
  }

  return info.location?.name || null;
}

const reveal =
  'opacity-0 [transform:translateY(-5px)] group-hover/photo:animate-[fadeInUp_0.4s_ease_forwards] motion-reduce:animate-none!';

function PhotoInformation({ info }: { info: Info }) {
  const t = useT();
  const enabled = useSetting('background.photoInformation');

  const [modal, setModal] = useState<'share' | 'exclude' | null>(null);

  const legacy = useSetting('app.widgetStyle') === 'legacy';

  const map = useSetting('background.photoMap');
  const crosshair = useSetting('background.mapCrosshair');

  if (info.hidden === true || !info.credit || !enabled) {
    return null;
  }

  const latitude = Number(info.latitude);
  const longitude = Number(info.longitude);
  const showMap =
    map &&
    info.latitude != null &&
    info.longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const text = primaryText(info);

  const close = () => setModal(null);

  const delays = ['[animation-delay:0.05s]', '[animation-delay:0.1s]', '[animation-delay:0.15s]'];
  const offset = showMap ? 1 : 0;

  const revealAt = (index: number) => cn(reveal, delays[index]);

  return (
    <ControlFrame
      id="photo"
      className="photoInformationHolder group/photo z-10 flex flex-col-reverse"
    >
      <Modal open={modal === 'share'} onClose={close} title={t('quote.widget.share')}>
        <ShareModal data={info.photoURL || info.url || ''} modalClose={close} />
      </Modal>

      <Modal
        open={modal === 'exclude'}
        onClose={close}
        title={t('background.widget.exclude.title')}
      >
        <ExcludeModal info={info} modalClose={close} />
      </Modal>

      {legacy ? (
        <div className="photoInformation-legacy z-99 flex cursor-[initial] items-center gap-[15px] text-[1.36em] [font-weight:bolder] text-white select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)] [&_a]:text-white [&_a]:no-underline [&_a:hover]:underline [&_svg]:text-[1.36em]">
          <InfoIcon />

          <span className="title">
            <span id="credit">
              <Credit info={info} />
            </span>
          </span>
        </div>
      ) : (
        <div className="photoInformation glass z-99 flex max-w-[400px] min-w-[320px] flex-row items-center px-[18px] py-3.5 text-[0.8em] font-light transition-[height] duration-800 ease-[cubic-bezier(0.075,0.82,0.165,1)] [animation:fadeIn_2s] group-hover/photo:h-auto group-hover/photo:flex-col group-hover/photo:items-start motion-reduce:transition-none motion-reduce:[animation:none]">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3.5">
              {showMap && (
                <Suspense
                  fallback={
                    <div className={mapSection(true)}>
                      <div className={mapContainer(true)} />
                    </div>
                  }
                >
                  <LocationMap
                    latitude={latitude}
                    longitude={longitude}
                    compact
                    crosshair={crosshair}
                  />
                </Suspense>
              )}

              <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                {text && (
                  <span
                    className="title overflow-hidden text-[18px] font-medium text-ellipsis whitespace-nowrap text-glass-foreground"
                    title={info.description || ''}
                  >
                    {text}
                  </span>
                )}

                <span className="subtitle attribution text-[14px] text-glass-muted" id="credit">
                  <Credit info={info} />
                </span>
              </div>
            </div>
          </div>

          <div className="hidden w-full flex-col opacity-0 transition-[opacity,translate] -translate-y-2.5 delay-100 duration-600 group-hover/photo:mt-2.5 group-hover/photo:grid group-hover/photo:translate-y-0 group-hover/photo:grid-cols-[auto_auto] group-hover/photo:gap-2.5 group-hover/photo:opacity-100 motion-reduce:transition-none">
            {showMap && (
              <div className={cn(revealAt(0), 'col-span-full')}>
                <Suspense fallback={<div className={mapContainer()} />}>
                  <LocationMap latitude={latitude} longitude={longitude} crosshair={crosshair} />
                </Suspense>
              </div>
            )}

            <div className={revealAt(offset)}>
              <Metadata info={info} />
            </div>

            <div className={cn(revealAt(offset + 1), 'col-span-full pt-4')}>
              <Actions
                info={info}
                onShare={() => setModal('share')}
                onExclude={() => setModal('exclude')}
              />
            </div>
          </div>
        </div>
      )}
    </ControlFrame>
  );
}

export default PhotoInformation;

import { lazy, Suspense, useState, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { HiMiniArrowUpRight } from 'react-icons/hi2';
import {
  MdCategory,
  MdFavorite,
  MdGetApp,
  MdInfo,
  MdIosShare,
  MdLocationOn,
  MdPhotoCamera,
  MdPhotoLibrary,
  MdVisibility,
  MdVisibilityOff,
} from 'react-icons/md';
import Modal from 'react-modal';
import { useNavigate } from 'react-router';
import { cn } from 'cn';
import { ShareModal } from '@/components/modals/share-modal';
import { Hint } from '@/components/ui/hint';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { getSetting, useSetting } from '@/lib/settings';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { mapContainer, mapSection } from '@/features/background/components/map-classes';
import type { PhotoInfo } from '@/features/background/api/transition';
import { addUTMParams, getAttributionConfig } from '@/features/background/utils/attribution-helper';
import { ExcludeModal } from '@/features/background/components/exclude-modal';
import { useFavourite } from '@/features/background/components/favourite';

const LocationMap = lazy(() => import('@/features/background/components/location-map'));

type Info = PhotoInfo & {
  url?: string;
  id?: string;
  source?: string;
  description?: string;
  location?: string | { name?: string };
  camera?: string;
  category?: string;
  latitude?: number | string;
  longitude?: number | string;
  photographerURL?: string;
  photoURL?: string;
  pack_id?: string;
  pack_name?: string;
  views?: number;
  downloads?: number;
  likes?: number;
};

const slug = (text: string) => text.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');
const locationName = (location: Info['location']) =>
  typeof location === 'string' ? location : location?.name || '';

async function download(info: Info) {
  const response = await fetch(getProxiedImageUrl(info.url ?? ''));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = `mue-${slug(info.credit ?? '')}-${slug(locationName(info.location) || 'unknown')}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  variables.stats.postEvent('feature', 'Background download');
  if (info.source === 'mue' && info.id) {
    fetch(`${variables.constants.API_URL}/images/${info.id}/download`, { method: 'POST' }).catch(
      () => {},
    );
  }
}

function packDisplayName(packId?: string, packName?: string) {
  if (packName) return packName;
  if (!packId) return null;
  const pack = (
    getSetting('installed') as { id?: string; name: string; display_name?: string }[]
  ).find((item) => item.id === packId);
  if (pack) return pack.display_name || pack.name;
  return packId
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function primaryText(info: Info) {
  if (info.description) {
    return info.description.length > 50
      ? `${info.description.substring(0, 50)}...`
      : info.description;
  }
  if (typeof info.location === 'string')
    return info.location.split(',').slice(-2).join(', ').trim();
  return info.location?.name || null;
}

const linkClass = 'text-brand no-underline hover:underline';

function Credit({ info }: { info: Info }) {
  const t = useT();
  const config = getAttributionConfig(info);
  const external = { target: '_blank', rel: 'noopener noreferrer', className: linkClass };

  let credit: ReactNode = info.credit;
  const photographer =
    info.photographerURL ||
    (info.source === 'mue' && info.credit
      ? `https://mue.photos/${info.credit.toLowerCase().replace(/\s+/g, '-')}`
      : null);
  if (config.photographer_link && photographer) {
    credit = (
      <a href={addUTMParams(photographer, config)} {...external}>
        {info.credit}
      </a>
    );
  }
  if (config.source_link && config.source_name) {
    credit = (
      <>
        {credit}
        {' on '}
        {config.source_url ? (
          <a href={addUTMParams(config.source_url, config)} {...external}>
            {config.source_name}
          </a>
        ) : (
          config.source_name
        )}
      </>
    );
  }

  const label = t('widgets.background.credit');
  const photo =
    config.photo_page_link && info.photoURL ? (
      <a href={addUTMParams(info.photoURL, config)} {...external}>
        {label}
      </a>
    ) : (
      label
    );

  return (
    <>
      {photo} {credit}
    </>
  );
}

function MetadataItem({
  icon: Icon,
  label,
  value,
}: {
  icon: IconType;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5 last:odd:col-span-full" title={label}>
      <Icon className="mt-0.5 shrink-0 text-[18px] text-glass-muted" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[11px] tracking-[0.5px] text-glass-muted uppercase opacity-70">
          {label}
        </span>
        <span className="overflow-hidden text-[13px] text-ellipsis text-glass-foreground">
          {value}
        </span>
      </div>
    </div>
  );
}

function Metadata({ info }: { info: Info }) {
  const t = useT();
  const navigate = useNavigate();
  const location = locationName(info.location);
  const pack = packDisplayName(info.pack_id, info.pack_name);
  const count = (value?: number) => (value != null ? value.toLocaleString() : null);

  const items = [
    location &&
      location !== 'N/A' && {
        icon: MdLocationOn,
        label: t('widgets.background.location'),
        value: location,
      },
    info.camera &&
      info.camera !== 'N/A' && {
        icon: MdPhotoCamera,
        label: t('widgets.background.camera'),
        value: info.camera,
      },
    info.category && {
      icon: MdCategory,
      label: t('widgets.background.category'),
      value: info.category[0]!.toUpperCase() + info.category.slice(1),
    },
    pack && {
      icon: MdPhotoLibrary,
      label: t('widgets.background.source'),
      value: (
        <span
          className="inline-flex cursor-pointer items-center gap-1 text-brand hover:underline [&>svg]:text-[14px]"
          onClick={(event) => {
            event.stopPropagation();
            navigate(`/discover/item/${info.pack_id}`);
          }}
        >
          {pack}
          <HiMiniArrowUpRight />
        </span>
      ),
    },
    count(info.views) && {
      icon: MdVisibility,
      label: t('widgets.background.views'),
      value: count(info.views),
    },
    count(info.downloads) && {
      icon: MdGetApp,
      label: t('widgets.background.downloads'),
      value: count(info.downloads),
    },
    count(info.likes) && {
      icon: MdFavorite,
      label: t('widgets.background.likes'),
      value: count(info.likes),
    },
  ].filter(Boolean) as { icon: IconType; label: string; value: ReactNode }[];

  return (
    <div className="mt-3.5 grid grid-cols-2 gap-3">
      {items.map((item) => (
        <MetadataItem key={item.label} {...item} />
      ))}
    </div>
  );
}

const actionIcon = 'glass-button p-[11px]! text-[1.3rem]!';

function Actions({
  info,
  onShare,
  onExclude,
}: {
  info: Info;
  onShare: () => void;
  onExclude: () => void;
}) {
  const t = useT();
  const favourite = useFavourite(info);

  return (
    <div className="hidden items-center gap-5 group-hover/photo:flex">
      {!info.offline && (
        <Hint label={t('widgets.quote.share')} side="top">
          <MdIosShare className={actionIcon} onClick={onShare} />
        </Hint>
      )}
      {!favourite.hidden && (
        <Hint label={favourite.label} side="top">
          <favourite.Icon className={cn(actionIcon, 'topicons')} onClick={favourite.toggle} />
        </Hint>
      )}
      {!info.offline && (
        <Hint label={t('widgets.background.download')} side="top">
          <MdGetApp className={actionIcon} onClick={() => download(info)} />
        </Hint>
      )}
      {info.pun && info.category && (
        <Hint label={t('widgets.background.exclude')} side="top">
          <MdVisibilityOff className={actionIcon} onClick={onExclude} />
        </Hint>
      )}
    </div>
  );
}

const reveal =
  'opacity-0 [transform:translateY(-5px)] group-hover/photo:animate-[fadeInUp_0.4s_ease_forwards] motion-reduce:animate-none!';

function PhotoInformation({ info }: { info: Info; api?: string; url?: string }) {
  const [modal, setModal] = useState<'share' | 'exclude' | null>(null);
  const enabled = useSetting('photoInformation');
  const legacy = useSetting('widgetStyle') === 'legacy';
  const map = useSetting('photoMap');
  const crosshair = useSetting('mapCrosshair');

  if (info.hidden === true || !info.credit || !enabled) return null;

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
  let revealed = 0;
  const next = () => cn(reveal, delays[revealed++]);

  return (
    <div className="photoInformationHolder group/photo absolute bottom-4 left-4 flex flex-col-reverse">
      <Modal
        closeTimeoutMS={300}
        isOpen={modal === 'share'}
        className="Modal mainModal"
        overlayClassName="Overlay"
        ariaHideApp={false}
        onRequestClose={close}
      >
        <ShareModal data={info.photoURL || info.url || ''} modalClose={close} />
      </Modal>
      <Modal
        closeTimeoutMS={300}
        isOpen={modal === 'exclude'}
        className="Modal mainModal"
        overlayClassName="Overlay"
        ariaHideApp={false}
        onRequestClose={close}
      >
        <ExcludeModal info={info} modalClose={close} />
      </Modal>

      {legacy ? (
        <div className="photoInformation-legacy z-99 flex cursor-[initial] items-center gap-[15px] text-[1.36em] [font-weight:bolder] text-white select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)] [&_a]:text-white [&_a]:no-underline [&_a:hover]:underline [&_svg]:text-[1.36em]">
          <MdInfo />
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
              <div className={cn(next(), 'col-span-full')}>
                <Suspense fallback={<div className={mapContainer()} />}>
                  <LocationMap latitude={latitude} longitude={longitude} crosshair={crosshair} />
                </Suspense>
              </div>
            )}
            <div className={next()}>
              <Metadata info={info} />
            </div>
            <div className={cn(next(), 'col-span-full pt-4')}>
              <Actions
                info={info}
                onShare={() => setModal('share')}
                onExclude={() => setModal('exclude')}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PhotoInformation;

import {
  ArrowUpRightIcon,
  CameraIcon,
  DownloadIcon,
  EyeIcon,
  HeartIcon,
  ImagesIcon,
  MapPinIcon,
  ShapesIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import { locationName, type Info } from '@/features/background/components/photo-info';
import { getLibrary } from '@/features/marketplace/library';

function packDisplayName(packId?: string, packName?: string) {
  if (packName) {
    return packName;
  }

  if (!packId) {
    return null;
  }

  const pack = getLibrary().installed.find((item) => item.id === packId);

  if (pack) {
    return pack.display_name || pack.name;
  }

  return packId
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function MetadataItem({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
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

export function Metadata({ info }: { info: Info }) {
  const t = useT();

  const location = locationName(info.location);
  const pack = packDisplayName(info.pack_id, info.pack_name);

  const count = (value?: number) => (value != null ? value.toLocaleString() : null);

  const items = [
    location &&
      location !== 'N/A' && {
        icon: MapPinIcon,
        label: t('background.widget.location'),
        value: location,
      },
    info.camera &&
      info.camera !== 'N/A' && {
        icon: CameraIcon,
        label: t('background.widget.camera'),
        value: info.camera,
      },
    info.category && {
      icon: ShapesIcon,
      label: t('background.widget.category'),
      value: info.category[0]!.toUpperCase() + info.category.slice(1),
    },
    pack && {
      icon: ImagesIcon,
      label: t('background.widget.source'),
      value: (
        <span
          className="inline-flex cursor-pointer items-center gap-1 text-brand hover:underline [&>svg]:text-[14px]"
          onClick={(event) => {
            event.stopPropagation();
            navigate(`/discover/item/${info.pack_id}`);
          }}
        >
          {pack}
          <ArrowUpRightIcon />
        </span>
      ),
    },
    count(info.views) && {
      icon: EyeIcon,
      label: t('background.widget.views'),
      value: count(info.views),
    },
    count(info.downloads) && {
      icon: DownloadIcon,
      label: t('background.widget.downloads'),
      value: count(info.downloads),
    },
    count(info.likes) && {
      icon: HeartIcon,
      label: t('background.widget.likes'),
      value: count(info.likes),
    },
  ].filter(Boolean) as { icon: LucideIcon; label: string; value: ReactNode }[];

  return (
    <div className="mt-3.5 grid grid-cols-2 gap-3">
      {items.map((item) => (
        <MetadataItem key={item.label} {...item} />
      ))}
    </div>
  );
}

import { Tooltip } from '@mue/ui/tooltip';
import { ArrowUpRightIcon, DownloadIcon, EyeIcon, HeartIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import { locationName, type Info } from '@/features/background/components/photo-info/photo-info';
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

export function Metadata({ info, title }: { info: Info; title: string | null }) {
  const t = useT();

  const location = locationName(info.location);
  const pack = packDisplayName(info.pack_id, info.pack_name);

  const details = [
    location &&
      location !== 'N/A' &&
      location !== title && { label: t('background.widget.location'), value: location },
    info.camera &&
      info.camera !== 'N/A' && { label: t('background.widget.camera'), value: info.camera },
    info.category && {
      label: t('background.widget.category'),
      value: info.category[0]!.toUpperCase() + info.category.slice(1),
    },
    pack && {
      label: t('background.widget.source'),
      value: (
        <button
          type="button"
          className="inline-flex max-w-full cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-start text-[13px] text-inherit underline decoration-current/35 underline-offset-3 hover:decoration-current"
          onClick={() => navigate(`/discover/item/${info.pack_id}`)}
        >
          {pack}
          <ArrowUpRightIcon className="shrink-0 text-[14px] text-glass-muted" />
        </button>
      ),
    },
  ].filter(Boolean) as { label: string; value: ReactNode }[];

  const stats = [
    { icon: EyeIcon, label: t('background.widget.views'), value: info.views },
    { icon: DownloadIcon, label: t('background.widget.downloads'), value: info.downloads },
    { icon: HeartIcon, label: t('background.widget.likes'), value: info.likes },
  ].filter(({ value }) => value != null);

  return (
    <>
      {stats.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-glass-muted">
          {stats.map(({ icon: Icon, label, value }) => (
            <Tooltip key={label} label={label}>
              <span className="inline-flex items-center gap-1.5">
                <Icon className="text-[14px]" />
                <span className="sr-only">{label}</span>
                {value?.toLocaleString()}
              </span>
            </Tooltip>
          ))}
        </div>
      )}

      {details.length > 0 && (
        <dl className="m-0 flex flex-col gap-2 text-[13px]">
          {details.map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="shrink-0 text-glass-muted">{label}</dt>
              <dd className="m-0 min-w-0 text-end wrap-break-word text-glass-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

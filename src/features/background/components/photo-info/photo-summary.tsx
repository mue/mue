import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';
import { InfoIcon } from 'lucide-react';

import { useSetting, useZoom } from '@/lib/settings';

import { tidyDescription } from '@/features/background/api/credit/tidy-description';
import { locationName, type PhotoInfo } from '@/features/background/api/shown/photo-info';
import { Credit } from '@/features/background/components/photo-info/photo-credit';
import { timing, usePhotoLayout } from '@/features/background/components/photo-info/photo-look';
import type { coordinatesOf } from '@/features/background/components/photo-info/photo-map';
import { PhotoThumbnail } from '@/features/background/components/photo-info/photo-thumbnail';

const shortPlace = (place: string) => {
  return place
    .split(',')
    .slice(-2)
    .map((part) => part.trim())
    .join(', ');
};

export function textOf(info: PhotoInfo) {
  const location = locationName(info.location);
  const place = location === 'N/A' ? '' : location;
  const description = tidyDescription(info.description);
  const title = shortPlace(place) || description || null;

  return { title, full: place || description, description };
}

export function PhotoText({ info }: { info: PhotoInfo }) {
  const zoom = useZoom('photoInfo.zoom');

  return (
    <div
      style={{ fontSize: `${1.36 * (zoom / 100)}em` }}
      className="photoInformation-legacy z-99 flex cursor-[initial] items-center gap-[15px] [font-weight:bolder] text-(--page-text,#fff) select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)] [&_a]:text-inherit [&_a]:no-underline [&_a:hover]:underline leading-none"
    >
      <InfoIcon className="size-[1.1em] shrink-0" />

      <span className="title leading-none">
        <span id="credit" data-part="credit">
          <Credit info={info} />
        </span>
      </span>
    </div>
  );
}

type SummaryProps = {
  info: PhotoInfo;
  coordinates?: ReturnType<typeof coordinatesOf>;
  opensDown?: boolean;
};

export function PhotoSummary({ info, coordinates, opensDown = false }: SummaryProps) {
  const titled = useSetting('photoInfo.title');
  const collapses = usePhotoLayout() === 'card';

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
      {coordinates && <PhotoThumbnail {...coordinates} collapses={collapses} />}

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

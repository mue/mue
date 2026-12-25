import { Skeleton } from '@mue/ui/skeleton';

import { useT } from '@/lib/i18n';
import { times } from '@/utils/times';

import { PackSkeletons } from '@/features/marketplace/components/pack-skeletons';
import { useThemeName } from '@/features/settings/api/use-theme-name';

const cards = 'grid grid-cols-2 gap-3 @min-[640px]:gap-4 @min-[768px]:grid-cols-4';

function Toolbar({ controls }: { controls: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 flex-1 basis-60 rounded-[10px]" />

      {controls && (
        <div className="flex gap-2">
          <Skeleton className="h-9 w-40 rounded-[10px] @min-[640px]:w-48" />
          <Skeleton className="h-9 w-36 rounded-[10px]" />
        </div>
      )}
    </div>
  );
}

function Themes() {
  const themeName = useThemeName();

  return (
    <>
      <Toolbar controls={false} />

      {themeName && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-[94px] rounded-[12px] @min-[640px]:max-w-sm" />
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-16" />

        <div className="grid grid-cols-2 gap-4 @min-[640px]:grid-cols-3 @min-[768px]:grid-cols-4">
          {times(12).map((index) => (
            <div key={index} className="flex flex-col gap-2">
              <Skeleton className="h-28 rounded-[12px]" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function List({ featured }: { featured: boolean }) {
  return (
    <>
      {featured && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-44" />

          <div className="grid gap-2 @min-[640px]:grid-cols-3 @min-[640px]:gap-3">
            {times(3).map((index) => (
              <Skeleton key={index} className="h-24 rounded-[12px] @min-[640px]:h-28" />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <Toolbar controls />
        <PackSkeletons count={8} className={cards} />
      </div>
    </>
  );
}

function Item() {
  return (
    <>
      <div className="flex flex-col gap-6 @min-[768px]:flex-row @min-[768px]:items-center">
        <div className="flex flex-1 items-center gap-5">
          <Skeleton className="size-14 shrink-0 rounded-[12px]" />

          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-44 max-w-full" />
          </div>
        </div>

        <Skeleton className="h-11 rounded-[10px] @min-[640px]:w-60" />
      </div>

      <Skeleton className="aspect-[16/9] shrink-0 rounded-[16px] @min-[640px]:aspect-[21/9]" />

      <div className="grid gap-8 @min-[768px]:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-3.5" />
          <Skeleton className="h-3.5 w-5/6" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>

        <Skeleton className="h-44 rounded-[12px]" />
      </div>
    </>
  );
}

type Props = { item: boolean; themes: boolean; featured: boolean };

export function DiscoverSkeleton({ item, themes, featured }: Props) {
  const t = useT();

  return (
    <div
      role="status"
      aria-label={t('app.loading')}
      className="pointer-events-none absolute inset-0 overflow-hidden md:ps-4"
    >
      <div className="@container">
        <div className="flex flex-col gap-8 py-6 ps-4 pe-[22px]">
          {item && <Item />}
          {!item && themes && <Themes />}
          {!item && !themes && <List featured={featured} />}
        </div>
      </div>
    </div>
  );
}

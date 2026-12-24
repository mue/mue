import { Skeleton } from '@mue/ui/skeleton';

import { useT } from '@/lib/i18n';
import { times } from '@/utils/times';

import { PackSkeletons } from '@/features/marketplace/components/pack-skeletons';

const cards = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3';

function List({ featured }: { featured: boolean }) {
  return (
    <>
      {featured && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-44" />

          <div className="grid grid-cols-3 gap-3">
            {times(3).map((index) => (
              <Skeleton key={index} className="h-28 rounded-[12px]" />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-11 rounded-[10px]" />

          <div className="flex justify-between">
            <Skeleton className="h-9 w-44 rounded-[10px]" />
            <Skeleton className="h-9 w-40 rounded-[10px]" />
          </div>
        </div>

        <PackSkeletons count={6} className={cards} />
      </div>
    </>
  );
}

function Item() {
  return (
    <>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Skeleton className="aspect-[16/10] rounded-[16px]" />

        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-11 rounded-[10px]" />
          <Skeleton className="mt-3 h-3.5" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      </div>

      <PackSkeletons count={3} className={cards} />
    </>
  );
}

export function DiscoverSkeleton({ item, featured }: { item: boolean; featured: boolean }) {
  const t = useT();

  return (
    <div
      role="status"
      aria-label={t('app.loading')}
      className="pointer-events-none absolute inset-0 flex flex-col gap-8 overflow-hidden py-6 pe-4 md:ps-8"
    >
      {item ? <Item /> : <List featured={featured} />}
    </div>
  );
}

import { Skeleton } from '@mue/ui/skeleton';

import { times } from '@/utils/values/times';

export function PackSkeletons({ count, className }: { count: number; className: string }) {
  return (
    <div aria-hidden className={className}>
      {times(count).map((index) => (
        <div key={index} className="overflow-hidden rounded-[12px] ring-1 ring-border">
          <Skeleton className="aspect-[4/3] rounded-none" />

          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

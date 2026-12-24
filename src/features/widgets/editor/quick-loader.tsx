import { Skeleton } from '@mue/ui/skeleton';

import { useT } from '@/lib/i18n';

const LABELS = ['w-20', 'w-28', 'w-16'];

export function QuickLoader() {
  const t = useT();

  return (
    <div role="status" aria-label={t('app.loading')} className="divide-y divide-border">
      {LABELS.map((width) => (
        <div key={width} className="flex h-12 items-center justify-between px-3">
          <Skeleton className={`h-3.5 ${width}`} />
          <Skeleton className="h-8 w-24" />
        </div>
      ))}
    </div>
  );
}

import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';

import { Photo } from '@/features/background/components/photo';

export function PhotoStage({ className, children }: { className?: string; children?: ReactNode }) {
  const t = useT();

  return (
    <figure
      aria-label={t('settings.header.preview')}
      className={cn(
        'relative isolate m-0 h-[240px] shrink-0 overflow-hidden rounded-[12px] ring-1 ring-border',
        className,
      )}
    >
      <Photo />
      {children}
    </figure>
  );
}

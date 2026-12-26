import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { useT } from '@/lib/i18n';

import { PhotoOnScreen } from '@/features/background/components/preview/photo';

type Props = Pick<ComponentProps<'figure'>, 'className' | 'style' | 'children'>;

export function PhotoStage({ className, style, children }: Props) {
  const t = useT();

  return (
    <figure
      aria-label={t('settings.header.preview')}
      className={cn(
        'relative isolate m-0 h-[240px] shrink-0 overflow-hidden rounded-[12px] ring-1 ring-border',
        className,
      )}
      style={style}
    >
      <PhotoOnScreen />
      {children}
    </figure>
  );
}

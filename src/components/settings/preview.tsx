import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useControlValue } from '@/components/settings/controls/control';
import { useT } from '@/lib/i18n';
import { useWidgetScope, type PathOf } from '@/lib/settings';

import { Photo } from '@/features/background/components/preview/photo';
import { usePageLook, useScopedLook } from '@/features/widgets/components/frame/use-widget-look';
import type { WidgetType } from '@/features/widgets/registry/registry';

export function WidgetPreview({
  setting,
  children,
}: {
  setting: PathOf<boolean>;
  children: ReactNode;
}) {
  const t = useT();
  const scope = useWidgetScope();
  const enabled = useControlValue<boolean>(setting);
  const pageLook = usePageLook();
  const look = useScopedLook(setting.split('.')[0] as WidgetType);

  return (
    <figure aria-label={t('settings.header.preview')} className="m-0 in-data-compact:hidden">
      <div
        inert
        data-widget={scope ?? undefined}
        data-widget-preview
        className={cn(
          'relative isolate grid h-[180px] place-items-center overflow-hidden rounded-[12px] p-5 text-center text-white ring-1 ring-border transition-opacity [text-shadow:0_0_20px_rgb(0_0_0/0.3)]',
          !enabled && 'opacity-40',
        )}
      >
        <Photo />
        <div
          className={cn('relative text-[var(--page-text,#fff)]', look.boxed && 'glass')}
          style={{ ...pageLook, ...look.style }}
        >
          {children}
        </div>
      </div>
    </figure>
  );
}

import type { ReactNode } from 'react';

import { useControlValue } from '@/components/settings/controls/control';
import { useT } from '@/lib/i18n';
import { useWidgetScope, type PathOf } from '@/lib/settings';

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

  const label = t('settings.header.preview');

  return (
    <figure className="in-data-compact:hidden m-0 mb-5 flex flex-col gap-2">
      <figcaption className="text-[12px] tracking-wider text-glass-muted uppercase">
        {label}
      </figcaption>

      <div
        inert
        data-widget={scope ?? undefined}
        className={`relative grid h-[220px] place-items-center overflow-hidden rounded-[12px] bg-[linear-gradient(135deg,#1c1c1c,#2e2e2e)] p-5 text-center text-white shadow-[0_0_0_1px_var(--modal-active)] [text-shadow:0_0_20px_rgb(0_0_0/0.3)] transition-opacity ${enabled ? '' : 'opacity-40'}`}
      >
        {children}
      </div>
    </figure>
  );
}

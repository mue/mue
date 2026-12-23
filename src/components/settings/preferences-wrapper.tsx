import { cn } from 'cn';
import type { ReactNode } from 'react';

import { useControlValue } from '@/components/settings/controls/control';
import { Slider } from '@/components/settings/controls/slider';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import type { PathOf } from '@/lib/settings';

export function PreferencesWrapper({
  setting,
  children,
}: {
  setting: PathOf<boolean>;
  children: ReactNode;
}) {
  const shown = useControlValue<boolean>(setting);

  return (
    <div
      className={cn('transition-opacity duration-200', !shown && 'cursor-not-allowed opacity-50')}
    >
      <div inert={!shown} className="flex flex-col gap-6">
        {children}
      </div>
    </div>
  );
}

export function ZoomRow({ name }: { name: PathOf<number> }) {
  const t = useT();
  const title = t('settings.appearance.accessibility.widget_zoom');

  return (
    <Row title={title} reset={name}>
      <Slider name={name} title={title} min={10} max={400} unit="%" />
    </Row>
  );
}

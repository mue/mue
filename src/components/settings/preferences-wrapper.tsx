import type { ReactNode } from 'react';
import { cn } from 'cn';
import { Slider } from '@/components/settings/controls/slider';
import { useT } from '@/lib/i18n';
import type { PathOf } from '@/lib/settings';
import { useControlValue } from '@/components/settings/controls/control';
import values from '@/config/slider-values.json';
import { Action, Content, Row } from '@/components/settings/settings-item';

type Props = {
  setting: PathOf<boolean>;
  zoomSetting?: PathOf<number>;
  visibilityToggle?: boolean;
  children?: ReactNode;
};

export function PreferencesWrapper({ setting, zoomSetting, children }: Props) {
  const t = useT();
  const shown = useControlValue<boolean>(setting);

  return (
    <div
      className={cn(
        'transition duration-400 ease-in-out',
        !shown && 'pointer-events-none opacity-50',
      )}
    >
      {zoomSetting && (
        <Row>
          <Content
            title={t('settings.appearance.accessibility.widget_zoom')}
            subtitle={t('settings.header.size.description')}
          />
          <Action>
            <Slider
              name={zoomSetting}
              title={t('settings.appearance.accessibility.widget_zoom')}
              min={10}
              max={400}
              marks={values.zoom}
            />
          </Action>
        </Row>
      )}
      {children}
    </div>
  );
}

export default PreferencesWrapper;

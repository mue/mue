import type { ReactNode } from 'react';
import { cn } from 'cn';
import { Slider } from 'components/Form/Settings/Slider/Slider';
import { useT } from 'contexts';
import { useRawSetting } from 'lib/settings';
import values from 'utils/data/slider_values.json';
import { Action, Content, Row } from '../Item/SettingsItem';

type Props = {
  setting: string;
  category?: string;
  zoomSetting?: string;
  zoomCategory?: string;
  visibilityToggle?: boolean;
  children?: ReactNode;
};

export function PreferencesWrapper({
  setting,
  category,
  zoomSetting,
  zoomCategory,
  children,
}: Props) {
  const t = useT();
  const shown = useRawSetting(setting) === 'true';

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
            title={t('modals.main.settings.sections.appearance.accessibility.widget_zoom')}
            subtitle={t('modals.main.settings.sections.header.size')}
          />
          <Action>
            <Slider
              name={zoomSetting}
              title={t('modals.main.settings.sections.appearance.accessibility.widget_zoom')}
              min={10}
              max={400}
              default={100}
              marks={values.zoom}
              category={zoomCategory || category}
            />
          </Action>
        </Row>
      )}
      {children}
    </div>
  );
}

export default PreferencesWrapper;

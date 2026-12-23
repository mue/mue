import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';

import { Segmented } from '@/components/settings/controls/segmented';
import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { FontRow } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';

const themes = [
  ['auto', <MonitorIcon key="icon" />],
  ['light', <SunIcon key="icon" />],
  ['dark', <MoonIcon key="icon" />],
] as const;

export function AppearanceOptions() {
  const t = useT();

  const theme = t('settings.appearance.theme.title');
  const style = t('settings.appearance.style.title');
  const shadow = t('settings.appearance.accessibility.text_shadow.title');
  const toast = t('settings.appearance.accessibility.toast_duration');

  return (
    <>
      <Header title={t('settings.appearance.title')} />

      <Group>
        <Row title={theme} description={t('settings.appearance.theme.description')}>
          <Segmented
            name="app.theme"
            label={theme}
            options={themes.map(([value, icon]) => ({
              value,
              icon,
              label: t(`settings.appearance.theme.options.${value}`),
            }))}
          />
        </Row>

        <Row title={style} description={t('settings.appearance.style.description')}>
          <Segmented
            name="app.widgetStyle"
            label={style}
            element=".other"
            options={(['new', 'legacy'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.style.options.${value}`),
            }))}
          />
        </Row>
      </Group>

      <Group title={t('settings.appearance.fonts')}>
        <FontRow font="app.widgetFont" title={t('settings.appearance.widget_font.title')} />
        <FontRow font="app.settingsFont" title={t('settings.appearance.settings_font.title')} />
      </Group>

      <Group title={t('settings.appearance.accessibility.title')}>
        <SwitchRow
          name="app.animations"
          title={t('settings.appearance.accessibility.animations')}
        />

        <Row title={shadow}>
          <Segmented
            name="app.textShadow"
            label={shadow}
            options={(['new', 'old', 'none'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.accessibility.text_shadow.options.${value}`),
            }))}
          />
        </Row>

        <Row title={toast} reset="app.toastDuration">
          <Slider
            title={toast}
            name="app.toastDuration"
            step={100}
            min={500}
            max={5000}
            unit="ms"
          />
        </Row>
      </Group>
    </>
  );
}

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Slider } from '@/components/settings/controls/slider';
import { Tiles } from '@/components/settings/controls/tiles';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { SurfaceRows } from '@/components/settings/surface-rows';
import { FontRow } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { readableOn } from '@/features/settings/api/contrast';
import { ORANGE } from '@/features/settings/api/theme';
import {
  ShadowPreview,
  StylePreview,
  ThemePreview,
} from '@/features/settings/sections/appearance-previews';
import type { SectionProps } from '@/features/settings/settings';

export function AppearanceOptions({ sectionName, onSubSectionChange }: SectionProps) {
  const t = useT();
  const custom = useSetting('app.theme') === 'custom';
  const { background } = useSetting('app.palette');

  const theme = t('settings.appearance.theme.title');
  const accent = t('settings.appearance.accent');
  const colour = t('common.appearance.color.title');
  const style = t('settings.appearance.style.title');
  const shadow = t('settings.appearance.accessibility.text_shadow.title');
  const toast = t('settings.appearance.accessibility.toast_duration');

  return (
    <>
      <Header title={t('settings.appearance.title')} />

      <Group>
        <Row stacked title={theme} description={t('settings.appearance.theme.description')}>
          <Tiles
            large
            blend
            name="app.theme"
            label={theme}
            options={(['auto', 'light', 'dark', 'custom'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.theme.options.${value}`),
              hint: value === 'auto' ? t('settings.appearance.theme.match_device') : undefined,
              preview: <ThemePreview theme={value} />,
            }))}
          />
        </Row>

        {custom ? (
          (['background', 'text', 'accent'] as const).map((part) => (
            <Row
              key={part}
              title={t(`settings.appearance.theme.palette.${part}`)}
              reset={`app.palette.${part}`}
            >
              <ColourPicker
                name={`app.palette.${part}`}
                label={t(`settings.appearance.theme.palette.${part}`)}
                unset={readableOn(background)}
              />
            </Row>
          ))
        ) : (
          <Row title={accent} reset="app.accent">
            <ColourPicker name="app.accent" label={accent} unset={ORANGE} />
          </Row>
        )}

        <Row
          title={t('settings.appearance.theme.gallery.title')}
          description={t('settings.appearance.theme.gallery.description')}
          onClick={() => onSubSectionChange('themes', sectionName)}
        />
      </Group>

      <Group title={t('widgets.settings.title')}>
        <Row stacked title={style} description={t('settings.appearance.style.description')}>
          <Tiles
            name="app.widgetStyle"
            label={style}
            options={(['new', 'legacy'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.style.options.${value}`),
              preview: <StylePreview legacy={value === 'legacy'} />,
            }))}
          />
        </Row>

        <Row stacked title={shadow}>
          <Tiles
            name="app.textShadow"
            label={shadow}
            options={(['new', 'old', 'none'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.accessibility.text_shadow.options.${value}`),
              preview: <ShadowPreview shadow={value} />,
            }))}
          />
        </Row>
      </Group>

      <Group title={t('settings.appearance.cards')}>
        <SurfaceRows base="app.surface" />
      </Group>

      <Group title={t('settings.appearance.fonts')}>
        <FontRow font="app.widgetFont" title={t('settings.appearance.widget_font.title')} />
        <Row title={colour} reset="app.widgetColour">
          <ColourPicker name="app.widgetColour" label={colour} />
        </Row>
        <FontRow font="app.settingsFont" title={t('settings.appearance.settings_font.title')} />
      </Group>

      <Group title={t('settings.appearance.accessibility.title')}>
        <SwitchRow
          name="app.animations"
          title={t('settings.appearance.accessibility.animations')}
        />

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

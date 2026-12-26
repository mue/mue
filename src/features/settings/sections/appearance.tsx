import { navigate } from 'wouter/use-hash-location';

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Segmented } from '@/components/settings/controls/segmented';
import { Slider } from '@/components/settings/controls/slider';
import { Tiles } from '@/components/settings/controls/tiles';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { SurfaceRows } from '@/components/settings/surface-rows';
import { FontRow } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { FONT_SOURCES } from '@/features/settings/api/look/fonts';
import { readableOn } from '@/features/settings/api/theme/contrast';
import { ORANGE } from '@/features/settings/api/theme/theme';
import { useThemeName } from '@/features/settings/api/theme/use-theme-name';
import {
  ShadowPreview,
  StylePreview,
  ThemePreview,
} from '@/features/settings/sections/appearance-previews';

export function AppearanceOptions() {
  const t = useT();
  const custom = useSetting('app.theme') === 'custom';
  const { background } = useSetting('app.palette');
  const themeName = useThemeName();

  const theme = t('settings.appearance.theme.title');
  const accent = t('settings.appearance.accent');
  const colour = t('common.appearance.color.title');
  const style = t('settings.appearance.style.title');
  const shadow = t('settings.appearance.accessibility.text_shadow.title');
  const fontSource = t('settings.appearance.font_source.title');
  const size = t('settings.appearance.accessibility.widgets_size');
  const toast = t('settings.appearance.accessibility.toast_duration');

  return (
    <>
      <Header title={t('settings.appearance.title')} />

      <Group>
        <Row stacked title={theme}>
          <Tiles
            blend
            name="app.theme"
            label={theme}
            options={(['auto', 'light', 'dark', 'custom'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.theme.options.${value}`),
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

        {custom && (
          <SwitchRow
            name="app.themeWidgets"
            title={t('settings.appearance.theme.widgets.title')}
            description={t('settings.appearance.theme.widgets.description')}
          />
        )}

        <Row
          title={t('settings.appearance.theme.gallery.title')}
          description={themeName}
          onClick={() => navigate('/discover/themes')}
        />
      </Group>

      <Group title={t('widgets.settings.title')}>
        <Row stacked title={style}>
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

        <Row title={colour} reset="app.widgetColour">
          <ColourPicker name="app.widgetColour" label={colour} />
        </Row>
      </Group>

      <Group title={t('settings.appearance.cards')}>
        <SurfaceRows base="app.surface" />
      </Group>

      <Group title={t('settings.appearance.fonts')}>
        <FontRow font="app.widgetFont" title={t('settings.appearance.widget_font.title')} />
        <FontRow font="app.settingsFont" title={t('settings.appearance.settings_font.title')} />

        <Row title={fontSource} description={t('settings.appearance.font_source.description')}>
          <Segmented
            name="app.fontSource"
            label={fontSource}
            options={FONT_SOURCES.map((value) => ({
              value,
              label: t(`settings.appearance.font_source.options.${value}`),
            }))}
          />
        </Row>
      </Group>

      <Group title={t('settings.appearance.accessibility.title')}>
        <SwitchRow
          name="app.animations"
          title={t('settings.appearance.accessibility.animations')}
        />

        <Row title={size} reset="app.widgetSize">
          <Slider title={size} name="app.widgetSize" step={5} min={50} max={200} unit="%" />
        </Row>

        <Row title={toast} reset="app.toastDuration">
          <Slider
            title={toast}
            name="app.toastDuration"
            step={500}
            min={1000}
            max={10000}
            unit="ms"
          />
        </Row>
      </Group>
    </>
  );
}

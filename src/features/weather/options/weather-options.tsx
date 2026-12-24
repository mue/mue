import { Segmented as SegmentedButtons } from '@mue/ui/segmented';

import { LocationSearch } from '@/components/settings/controls/location-search';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { layoutOf } from '@/features/weather/api/weather';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const details = [
  ['weather.details.description', 'show_description'],
  ['weather.details.cloudiness', 'cloudiness'],
  ['weather.details.humidity', 'humidity'],
  ['weather.details.visibility', 'visibility'],
  ['weather.details.windSpeed', 'wind_speed'],
  ['weather.details.atmosphericPressure', 'atmospheric_pressure'],
] as const;

const units = [
  ['celsius', '°C'],
  ['fahrenheit', '°F'],
  ['kelvin', 'K'],
] as const;

const TYPES = { text: 'sentence', small: 'compact', card: 'standard' } as const;

const useLayout = () => layoutOf(useSetting('weather.type'), useSetting('weather.forecast'));

export function WeatherQuick() {
  const t = useT();
  const layout = useLayout();
  const { setSetting } = useSettingActions();

  const location = t('weather.settings.location.title');
  const format = t('weather.settings.temp_format.title');
  const layoutTitle = t('weather.settings.layout.title');

  return (
    <>
      <Row title={location}>
        <LocationSearch label={location} placeholder={t('weather.settings.location.placeholder')} />
      </Row>

      <Row title={format}>
        <Segmented
          name="weather.tempFormat"
          label={format}
          options={units.map(([value, unit]) => ({
            value,
            label: (
              <>
                <span aria-hidden>{unit}</span>
                <span className="sr-only">
                  {t(`weather.settings.temp_format.options.${value}`)}
                </span>
              </>
            ),
          }))}
        />
      </Row>

      <Row title={layoutTitle}>
        <SegmentedButtons
          label={layoutTitle}
          value={layout}
          onChange={(next) => setSetting('weather.type', TYPES[next])}
          options={(['text', 'small', 'card'] as const).map((value) => ({
            value,
            label: t(`weather.settings.layout.options.${value}`),
          }))}
        />
      </Row>

      {layout === 'card' && (
        <SwitchRow name="weather.forecast" title={t('weather.settings.forecast.title')} />
      )}
    </>
  );
}

export function WeatherOptions() {
  const t = useT();

  const { setSetting } = useSettingActions();
  const expanded = useSetting('weather.type') === 'expanded';
  const card = useLayout() === 'card';

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="weather.enabled">
        <Group>
          <WeatherQuick />

          <ZoomRow name="weather.zoom" />
        </Group>

        {card && (
          <Group>
            <SwitchRow
              value={expanded}
              onChange={(on) => setSetting('weather.type', on ? 'expanded' : 'standard')}
              title={t('weather.settings.details')}
            />

            {expanded &&
              details.map(([name, key]) => (
                <SwitchRow key={name} name={name} title={t(`weather.settings.extra_info.${key}`)} />
              ))}
          </Group>
        )}

        <WidgetAppearance widget="weather" />
      </PreferencesWrapper>
    </>
  );
}

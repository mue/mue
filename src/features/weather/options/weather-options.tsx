import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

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

export function WeatherQuick() {
  const t = useT();

  const location = t('weather.settings.location.title');
  const format = t('weather.settings.temp_format.title');
  const type = t('weather.settings.widget_type.title');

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

      <Row title={type}>
        <Dropdown
          label={type}
          name="weather.type"
          items={(['sentence', 'compact', 'basic', 'standard', 'expanded'] as const).map((key) => ({
            value: key,
            text: t(`weather.settings.widget_type.options.${key}`),
          }))}
        />
      </Row>
    </>
  );
}

export function WeatherOptions() {
  const t = useT();

  const type = useSetting('weather.type');

  const expanded = type === 'expanded';
  const card = type !== 'sentence' && type !== 'compact';

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="weather.enabled">
        <Group>
          <WeatherQuick />

          {card && (
            <SwitchRow
              name="weather.forecast"
              title={t('weather.settings.forecast.title')}
              description={t('weather.settings.forecast.description')}
            />
          )}

          <ZoomRow name="weather.zoom" />
        </Group>

        {expanded && (
          <Group title={t('weather.settings.extra_info.title')}>
            {details.map(([name, key]) => (
              <SwitchRow key={name} name={name} title={t(`weather.settings.extra_info.${key}`)} />
            ))}
          </Group>
        )}

        <WidgetAppearance widget="weather" />
      </PreferencesWrapper>
    </>
  );
}

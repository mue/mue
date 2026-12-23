import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

const extras = [
  ['weather.extraInfo.description', 'show_description'],
  ['weather.extraInfo.cloudiness', 'cloudiness'],
  ['weather.extraInfo.humidity', 'humidity'],
  ['weather.extraInfo.visibility', 'visibility'],
  ['weather.extraInfo.windSpeed', 'wind_speed'],
  ['weather.extraInfo.windDirection', 'wind_direction'],
  ['weather.extraInfo.atmosphericPressure', 'atmospheric_pressure'],
] as const;

const units = [
  ['celsius', '°C'],
  ['fahrenheit', '°F'],
  ['kelvin', 'K'],
] as const;

export function WeatherOptions() {
  const t = useT();

  const custom = useSetting('weather.type') === 'custom';
  const windSpeedOff = !useSetting('weather.extraInfo.windSpeed');

  const location = t('weather.settings.location.title');
  const format = t('weather.settings.temp_format.title');
  const type = t('weather.settings.widget_type.title');

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="weather.enabled">
        <Group>
          <Row title={location}>
            <LocationSearch
              label={location}
              placeholder={t('weather.settings.location.placeholder')}
            />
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
              items={(['basic', 'standard', 'expanded', 'custom'] as const).map((key) => ({
                value: key,
                text: t(`weather.settings.widget_type.options.${key}`),
              }))}
            />
          </Row>

          <ZoomRow name="weather.zoom" />
        </Group>

        {custom && (
          <Group title={t('weather.settings.custom_settings')}>
            {extras.map(([name, key]) => (
              <SwitchRow
                key={name}
                name={name}
                title={t(`weather.settings.extra_info.${key}`)}
                disabled={name === 'weather.extraInfo.windDirection' && windSpeedOff}
              />
            ))}
          </Group>
        )}
      </PreferencesWrapper>
    </>
  );
}

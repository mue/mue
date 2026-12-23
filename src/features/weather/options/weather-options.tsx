import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Radio } from '@/components/settings/controls/radio';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { useT } from '@/lib/i18n';
import { useRawSetting } from '@/lib/settings';

const extras = [
  ['weatherdescription', 'show_description'],
  ['cloudiness', 'cloudiness'],
  ['humidity', 'humidity'],
  ['visibility', 'visibility'],
  ['windspeed', 'wind_speed'],
  ['windDirection', 'wind_direction'],
  ['atmosphericpressure', 'atmospheric_pressure'],
] as const;

export function WeatherOptions() {
  const t = useT();
  const custom = (useRawSetting('weatherType') ?? '1') === '4';
  const windSpeedOff = (useRawSetting('windspeed') ?? 'true') !== 'true';

  return (
    <>
      <Header title={t('weather.settings.title')} setting="weatherEnabled" visibilityToggle />
      <PreferencesWrapper setting="weatherEnabled" zoomSetting="zoomWeather" visibilityToggle>
        <Row>
          <Content title={t('weather.settings.widget_type.title')} />
          <Action>
            <Dropdown
              label={t('time.settings.type.title')}
              name="weatherType"
              items={(['basic', 'standard', 'expanded', 'custom'] as const).map((key, index) => ({
                value: String(index + 1),
                text: t(`weather.settings.widget_type.options.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t('weather.settings.location.title')} />
          <Action>
            <LocationSearch
              label={t('weather.settings.location.title')}
              name="location"
              placeholder={t('weather.settings.location.placeholder')}
            />
          </Action>
        </Row>
        <Row final={!custom}>
          <Content title={t('weather.settings.temp_format.title')} />
          <Action>
            <Radio
              name="tempformat"
              options={(
                [
                  ['celsius', '°C'],
                  ['fahrenheit', '°F'],
                  ['kelvin', 'K'],
                ] as const
              ).map(([value, unit]) => ({
                name: `${t(`weather.settings.temp_format.options.${value}`)} (${unit})`,
                value,
              }))}
            />
          </Action>
        </Row>
        {custom && (
          <Row final>
            <Content title={t('weather.settings.custom_settings')} />
            <Action>
              {extras.map(([name, key]) => (
                <Checkbox
                  key={name}
                  name={name}
                  text={t(`weather.settings.extra_info.${key}`)}
                  disabled={name === 'windDirection' && windSpeedOff}
                />
              ))}
            </Action>
          </Row>
        )}
      </PreferencesWrapper>
    </>
  );
}

export default WeatherOptions;

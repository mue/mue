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
      <Header
        title={t('modals.main.settings.sections.weather.title')}
        setting="weatherEnabled"
        visibilityToggle
      />
      <PreferencesWrapper setting="weatherEnabled" zoomSetting="zoomWeather" visibilityToggle>
        <Row>
          <Content title={t('modals.main.settings.sections.weather.widget_type')} />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.time.type')}
              name="weatherType"
              items={(['basic', 'standard', 'expanded', 'custom'] as const).map((key, index) => ({
                value: String(index + 1),
                text: t(`modals.main.settings.sections.weather.options.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t('modals.main.settings.sections.weather.location')} />
          <Action>
            <LocationSearch
              label={t('modals.main.settings.sections.weather.location')}
              name="location"
              placeholder={t('modals.main.settings.sections.weather.location_placeholder')}
            />
          </Action>
        </Row>
        <Row final={!custom}>
          <Content title={t('modals.main.settings.sections.weather.temp_format.title')} />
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
                name: `${t(`modals.main.settings.sections.weather.temp_format.${value}`)} (${unit})`,
                value,
              }))}
            />
          </Action>
        </Row>
        {custom && (
          <Row final>
            <Content title={t('modals.main.settings.sections.weather.custom_settings')} />
            <Action>
              {extras.map(([name, key]) => (
                <Checkbox
                  key={name}
                  name={name}
                  text={t(`modals.main.settings.sections.weather.extra_info.${key}`)}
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

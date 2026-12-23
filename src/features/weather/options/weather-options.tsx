import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Radio } from '@/components/settings/controls/radio';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

const extras = [
  ['weather.extraInfo.description', 'show_description'],
  ['weather.extraInfo.cloudiness', 'cloudiness'],
  ['weather.extraInfo.humidity', 'humidity'],
  ['weather.extraInfo.visibility', 'visibility'],
  ['weather.extraInfo.windSpeed', 'wind_speed'],
  ['weather.extraInfo.windDirection', 'wind_direction'],
  ['weather.extraInfo.atmosphericPressure', 'atmospheric_pressure'],
] as const;

export function WeatherOptions() {
  const t = useT();
  const custom = useSetting('weather.type') === 'custom';
  const windSpeedOff = !useSetting('weather.extraInfo.windSpeed');

  return (
    <>
      <Header title={t('weather.settings.title')} setting="weather.enabled" visibilityToggle />
      <PreferencesWrapper setting="weather.enabled" zoomSetting="weather.zoom" visibilityToggle>
        <Row>
          <Content title={t('weather.settings.widget_type.title')} />
          <Action>
            <Dropdown
              label={t('time.settings.type.title')}
              name="weather.type"
              items={(['basic', 'standard', 'expanded', 'custom'] as const).map((key) => ({
                value: key,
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
              placeholder={t('weather.settings.location.placeholder')}
            />
          </Action>
        </Row>
        <Row final={!custom}>
          <Content title={t('weather.settings.temp_format.title')} />
          <Action>
            <Radio
              name="weather.tempFormat"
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
                  disabled={name === 'weather.extraInfo.windDirection' && windSpeedOff}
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

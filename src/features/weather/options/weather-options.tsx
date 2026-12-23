import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Radio } from '@/components/settings/controls/radio';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { useT } from '@/lib/i18n/translation-context';
import { useRawSetting } from '@/lib/settings';

const section = 'modals.main.settings.sections.weather';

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
        title={t(`${section}.title`)}
        setting="weatherEnabled"
        category="widgets"
        visibilityToggle
      />
      <PreferencesWrapper
        setting="weatherEnabled"
        zoomSetting="zoomWeather"
        zoomCategory="weather"
        visibilityToggle
      >
        <Row>
          <Content title={t(`${section}.widget_type`)} />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.time.type')}
              name="weatherType"
              category="weather"
              items={(['basic', 'standard', 'expanded', 'custom'] as const).map((key, index) => ({
                value: String(index + 1),
                text: t(`${section}.options.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${section}.location`)} />
          <Action>
            <LocationSearch
              label={t(`${section}.location`)}
              name="location"
              category="weather"
              placeholder={t(`${section}.location_placeholder`)}
            />
          </Action>
        </Row>
        <Row final={!custom}>
          <Content title={t(`${section}.temp_format.title`)} />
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
                name: `${t(`${section}.temp_format.${value}`)} (${unit})`,
                value,
              }))}
              category="weather"
            />
          </Action>
        </Row>
        {custom && (
          <Row final>
            <Content title={t(`${section}.custom_settings`)} />
            <Action>
              {extras.map(([name, key]) => (
                <Checkbox
                  key={name}
                  name={name}
                  text={t(`${section}.extra_info.${key}`)}
                  category="weather"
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

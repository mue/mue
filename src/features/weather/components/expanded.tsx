import type { IconType } from 'react-icons';
import { MdDisabledVisible } from 'react-icons/md';
import { WiBarometer, WiCloud, WiHumidity, WiWindy } from 'react-icons/wi';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { WeatherData } from '@/features/weather/api/weather';
import { WeatherIcon } from '@/features/weather/components/weather-icon';
import { WindDirectionIcon } from '@/features/weather/components/wind-direction-icon';

type Item = {
  setting:
    | 'cloudiness'
    | 'windspeed'
    | 'atmosphericpressure'
    | 'weatherdescription'
    | 'visibility'
    | 'humidity';
  key: keyof WeatherData;
  title:
    | 'cloudiness'
    | 'wind_speed'
    | 'atmospheric_pressure'
    | 'weather_description'
    | 'visibility'
    | 'humidity'
    | 'min_temp'
    | 'max_temp';
  icon?: IconType;
  unit?: string;
};

const items: Item[] = [
  { setting: 'cloudiness', key: 'cloudiness', title: 'cloudiness', icon: WiCloud, unit: '%' },
  { setting: 'windspeed', key: 'wind_speed', title: 'wind_speed', icon: WiWindy, unit: 'm/s' },
  {
    setting: 'atmosphericpressure',
    key: 'pressure',
    title: 'atmospheric_pressure',
    icon: WiBarometer,
    unit: 'hPa',
  },
  { setting: 'weatherdescription', key: 'description', title: 'weather_description' },
  {
    setting: 'visibility',
    key: 'visibility',
    title: 'visibility',
    icon: MdDisabledVisible,
    unit: 'm',
  },
  { setting: 'humidity', key: 'humidity', title: 'humidity', icon: WiHumidity, unit: '%' },
];

export function Expanded({ weather, type }: { weather: WeatherData; type: number }) {
  const t = useT();
  const chosen = {
    cloudiness: useSetting('cloudiness'),
    windspeed: useSetting('windspeed'),
    atmosphericpressure: useSetting('atmosphericpressure'),
    weatherdescription: useSetting('weatherdescription'),
    visibility: useSetting('visibility'),
    humidity: useSetting('humidity'),
  };
  const shown = items.filter((item) => type === 3 || (type > 3 && chosen[item.setting]));

  if (!shown.length) return null;

  return (
    <div className="weatherExpandedInfo border-t border-glass-button-hover px-[25px] pb-[25px] text-left">
      <span className="subtitle text-[14px] text-glass-muted">
        {t('widgets.weather.extra_information')}
      </span>
      <div className="grid grid-cols-2 gap-2.5 text-[18px] capitalize [&_svg]:text-glass-muted">
        {shown.map(({ setting, key, title, icon: Icon, unit }) => (
          <Tooltip key={setting}>
            <TooltipTrigger asChild>
              <span className="flex w-full items-center gap-2.5">
                {Icon ? (
                  <Icon className="grid items-center text-[21px]" />
                ) : (
                  <WeatherIcon name={weather.icon} className="grid items-center text-[21px]" />
                )}
                {`${weather[key]} ${unit ?? ''}`}
                {setting === 'windspeed' && (
                  <div className="grid text-[25px]">
                    <WindDirectionIcon degrees={weather.wind_degrees} />
                  </div>
                )}
              </span>
            </TooltipTrigger>
            <TooltipContent side="left">
              {t(`modals.main.settings.sections.weather.extra_info.${title}`)}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

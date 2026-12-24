import {
  CloudIcon,
  DropletsIcon,
  EyeIcon,
  GaugeIcon,
  WindIcon,
  type LucideIcon,
} from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { WeatherData } from '@/features/weather/api/weather';
import { WeatherIcon } from '@/features/weather/components/weather-icon';
import { WindDirectionIcon } from '@/features/weather/components/wind-direction-icon';

type Item = {
  setting:
    | 'cloudiness'
    | 'windSpeed'
    | 'atmosphericPressure'
    | 'description'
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
  icon?: LucideIcon;
  unit?: string;
};

const items: Item[] = [
  { setting: 'cloudiness', key: 'cloudiness', title: 'cloudiness', icon: CloudIcon, unit: '%' },
  { setting: 'windSpeed', key: 'wind_speed', title: 'wind_speed', icon: WindIcon, unit: 'm/s' },
  {
    setting: 'atmosphericPressure',
    key: 'pressure',
    title: 'atmospheric_pressure',
    icon: GaugeIcon,
    unit: 'hPa',
  },
  { setting: 'description', key: 'description', title: 'weather_description' },
  {
    setting: 'visibility',
    key: 'visibility',
    title: 'visibility',
    icon: EyeIcon,
    unit: 'm',
  },
  { setting: 'humidity', key: 'humidity', title: 'humidity', icon: DropletsIcon, unit: '%' },
];

export function Expanded({ weather }: { weather: WeatherData }) {
  const t = useT();
  const chosen = useSetting('weather.details');

  const shown = items.filter(({ setting }) => chosen[setting]);

  if (!shown.length) {
    return null;
  }

  return (
    <div
      data-part="details"
      className="weatherExpandedInfo border-t border-glass-foreground/12 px-[25px] pb-[25px] text-left"
    >
      <span className="subtitle text-[14px] text-glass-muted">
        {t('weather.widget.extra_information')}
      </span>

      <div className="grid grid-cols-2 gap-2.5 text-[18px] capitalize [&_svg]:text-glass-muted">
        {shown.map(({ setting, key, title, icon: Icon, unit }) => (
          <Hint key={setting} label={t(`weather.settings.extra_info.${title}`)} side="left">
            <span className="flex w-full items-center gap-2.5">
              {Icon ? (
                <Icon className="grid items-center text-[21px]" />
              ) : (
                <WeatherIcon name={weather.icon} className="grid items-center text-[21px]" />
              )}

              {`${weather[key]} ${unit ?? ''}`}

              {setting === 'windSpeed' && (
                <div className="grid text-[25px]">
                  <WindDirectionIcon degrees={weather.wind_degrees} />
                </div>
              )}
            </span>
          </Hint>
        ))}
      </div>
    </div>
  );
}

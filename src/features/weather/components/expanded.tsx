import { useNumberLocale } from '@/hooks/use-number-locale';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { formatNumber } from '@/utils/format/format-number';

import type { WeatherData } from '@/features/weather/api/weather';
import { WindDirectionIcon } from '@/features/weather/components/wind-direction-icon';

const ITEMS = [
  { setting: 'humidity', key: 'humidity', title: 'humidity', unit: '%' },
  { setting: 'cloudiness', key: 'cloudiness', title: 'cloudiness', unit: '%' },
  { setting: 'windSpeed', key: 'wind_speed', title: 'wind_speed', unit: ' m/s' },
  { setting: 'visibility', key: 'visibility', title: 'visibility', unit: ' km' },
  {
    setting: 'atmosphericPressure',
    key: 'pressure',
    title: 'atmospheric_pressure',
    unit: ' hPa',
  },
] as const;

export function Expanded({ weather }: { weather: WeatherData }) {
  const t = useT();
  const locale = useNumberLocale();
  const chosen = useSetting('weather.details');

  const shown = ITEMS.filter(({ setting, key }) => chosen[setting] && weather[key] != null);

  if (!shown.length) {
    return null;
  }

  const amount = (key: (typeof ITEMS)[number]['key']) => {
    const value = Number(weather[key]);

    return formatNumber(key === 'visibility' ? Math.round(value / 100) / 10 : value, locale);
  };

  return (
    <dl
      data-part="details"
      className="weatherExpandedInfo m-0 grid grid-cols-2 gap-x-4 gap-y-3 border-0 border-t border-solid border-glass-foreground/12 px-5 py-4"
    >
      {shown.map(({ setting, key, title, unit }) => (
        <div key={setting} className="flex min-w-0 flex-col gap-0.5">
          <dt className="subtitle text-[12px] leading-snug text-glass-muted">
            {t(`weather.settings.extra_info.${title}`)}
          </dt>

          <dd className="m-0 flex items-center gap-1 text-[15px] font-medium">
            {amount(key)}
            {unit}
            {setting === 'windSpeed' && <WindDirectionIcon degrees={weather.wind_degrees} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

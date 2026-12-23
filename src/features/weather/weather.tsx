import { useEffect, useState } from 'react';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { formatNumber } from '@/utils/format-number';
import {
  convertTemperature,
  fetchWeather,
  locationName,
  parseLocation,
  temperatureSymbol,
  type WeatherResult,
} from '@/features/weather/api/weather';
import { Expanded } from '@/features/weather/components/expanded';
import { WeatherIcon } from '@/features/weather/components/weather-icon';
import { WeatherSkeleton } from '@/features/weather/components/weather-skeleton';

export function WeatherWidget() {
  const t = useT();
  const storedLocation = useSetting('location');
  const format = useSetting('tempformat');
  const type = useSetting('weatherType');
  const zoom = useSetting('zoomWeather');
  const [result, setResult] = useState<{ location: string; value: WeatherResult } | null>(null);
  const location = parseLocation(storedLocation);

  useEffect(() => {
    let current = true;
    fetchWeather(parseLocation(storedLocation)).then((value) => {
      if (current) setResult({ location: storedLocation, value });
    });
    return () => {
      current = false;
    };
  }, [storedLocation]);

  if (result?.location !== storedLocation) return <WeatherSkeleton type={type} />;

  const { value } = result;
  const temperature = (kelvin: number) =>
    `${formatNumber(convertTemperature(kelvin, format))}${temperatureSymbol(format, variables.languagecode || 'en_GB')}`;
  const style = { fontSize: `${zoom / 100}em` };
  const shell =
    'weather glass absolute right-4 bottom-4 flex cursor-[initial] flex-col select-none animate-in fade-in duration-1000';

  if (value.status !== 'ok') {
    return (
      <div className={shell} style={style}>
        <span className="loc">
          {value.status === 'not_found'
            ? t('widgets.weather.not_found')
            : t('widgets.weather.fetch_error')}
        </span>
      </div>
    );
  }

  const weather = value.data;

  return (
    <div className={shell} style={style}>
      <div className="flex flex-col justify-between p-[25px] [&_svg]:text-[2em]!">
        <div className="flex w-full flex-row items-center justify-between">
          <div className="weathericon flex items-center">
            <WeatherIcon name={weather.icon} className="grid items-center" />
            <span className="text-[34px]">{temperature(weather.temp)}</span>
          </div>
          {type >= 2 && (
            <span className="flex flex-col justify-evenly">
              <span className="subtitle text-[14px] text-glass-muted">
                {temperature(weather.temp_min)}
              </span>
              <span className="subtitle text-[14px] text-glass-muted">
                {temperature(weather.temp_max)}
              </span>
            </span>
          )}
        </div>
        {type >= 2 && (
          <div className="flex w-full flex-row items-center justify-between gap-[25px] text-[18px] text-[#333] dark:text-[#e7e7e7] [&>span]:flex [&>span]:items-center">
            <span>
              {t('widgets.weather.feels_like', { amount: temperature(weather.feels_like) })}
            </span>
            <span className="loc">{locationName(location)}</span>
          </div>
        )}
      </div>
      {type >= 3 && <Expanded weather={weather} type={type} />}
    </div>
  );
}

export default WeatherWidget;

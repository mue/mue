import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { formatNumber } from '@/utils/format-number';

import {
  convertTemperature,
  fetchWeather,
  locationName,
  resolveLocation,
  temperatureSymbol,
  WEATHER_LEVELS,
  type WeatherResult,
} from '@/features/weather/api/weather';
import { Expanded } from '@/features/weather/components/expanded';
import { Forecast } from '@/features/weather/components/forecast';
import { WeatherIcon } from '@/features/weather/components/weather-icon';
import { WeatherSkeleton } from '@/features/weather/components/weather-skeleton';

const SAMPLE: WeatherResult = {
  status: 'ok',
  data: {
    icon: '02d',
    description: '',
    temp: 284,
    temp_min: 280,
    temp_max: 286,
    feels_like: 282,
    humidity: 70,
    wind_speed: 3,
    wind_degrees: 90,
    cloudiness: 20,
    visibility: 10000,
    pressure: 1015,
  },
};

function WeatherWidget({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const locale = useNumberLocale();

  const location = resolveLocation(useSetting('weather.location'));

  const format = useSetting('weather.tempFormat');
  const forecast = useSetting('weather.forecast');

  const kind = useSetting('weather.type');
  const type = WEATHER_LEVELS[kind];

  const zoom = useSetting('weather.zoom');
  const style = { zoom: zoom / 100 };

  const { data = null } = useQuery({
    enabled: !preview,
    queryKey: ['weather', location],
    queryFn: ({ signal }) => fetchWeather(location, signal),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  });

  const value = preview ? SAMPLE : data;

  if (!value && kind === 'sentence') {
    return null;
  }

  if (!value) {
    return <WeatherSkeleton type={type} style={style} />;
  }

  const temperature = (kelvin: number) => {
    return `${formatNumber(convertTemperature(kelvin, format), locale)}${temperatureSymbol(format, language)}`;
  };

  const shell =
    'weather glass flex cursor-[initial] flex-col select-none animate-in fade-in [animation-duration:1s]';

  if (value.status !== 'ok') {
    return (
      <div className={shell} style={style}>
        <span className="loc">
          {value.status === 'not_found'
            ? t('weather.widget.not_found')
            : t('weather.widget.fetch_error')}
        </span>
      </div>
    );
  }

  const weather = value.data;

  if (kind === 'sentence') {
    const amounts = { temperature: temperature(weather.temp), high: temperature(weather.temp_max) };

    return (
      <p
        className="weather m-0 cursor-default text-[20px] leading-[1.4] font-medium select-none first-letter:uppercase"
        style={style}
      >
        {weather.description
          ? t('weather.widget.sentence', { ...amounts, description: weather.description })
          : t('weather.widget.sentence_short', amounts)}
      </p>
    );
  }

  if (kind === 'compact') {
    return (
      <div data-part="card" className={cn(shell, 'px-3 py-2')} style={style}>
        <div data-part="icon" className="weathericon flex items-center gap-2 [&_svg]:size-6!">
          <WeatherIcon name={weather.icon} className="grid items-center" />
          <span data-part="temperature" className="text-[18px] font-medium">
            {temperature(weather.temp)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div data-part="card" className={shell} style={style}>
      <div className="flex flex-col justify-between p-[25px] [&_svg]:text-[2em]!">
        <div className="flex w-full flex-row items-center justify-between">
          <div data-part="icon" className="weathericon flex items-center">
            <WeatherIcon name={weather.icon} className="grid items-center" />
            <span data-part="temperature" className="text-[34px]">
              {temperature(weather.temp)}
            </span>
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
          <div className="flex w-full flex-row items-center justify-between gap-[25px] text-[18px] text-glass-soft [&>span]:flex [&>span]:items-center">
            <span data-part="feels-like">
              {t('weather.widget.feels_like', { amount: temperature(weather.feels_like) })}
            </span>

            <span data-part="place" className="loc">
              {locationName(location)}
            </span>
          </div>
        )}
      </div>

      {type >= 3 && <Expanded weather={weather} />}

      {forecast && <Forecast location={location} temperature={temperature} preview={preview} />}
    </div>
  );
}

export default WeatherWidget;

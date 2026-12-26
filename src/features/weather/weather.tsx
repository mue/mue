import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';
import { formatNumber } from '@/utils/format/format-number';

import { keepLast, lastAnswer } from '@/features/weather/api/last-answers';
import {
  convertTemperature,
  fetchWeather,
  layoutOf,
  locationName,
  resolveLocation,
  temperatureSymbol,
  weatherLanguage,
  type WeatherResult,
} from '@/features/weather/api/weather';
import { Expanded } from '@/features/weather/components/expanded';
import { Forecast } from '@/features/weather/components/forecast';
import { WeatherIcon } from '@/features/weather/components/weather-icon';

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

const isOk = ({ status }: WeatherResult) => status === 'ok';

function WeatherWidget({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const locale = useNumberLocale();

  const location = resolveLocation(useSetting('weather.location'));

  const format = useSetting('weather.tempFormat');
  const forecast = useSetting('weather.forecast');

  const type = useSetting('weather.type');
  const details = useSetting('weather.details');
  const layout = layoutOf(type, forecast);
  const expanded = type === 'expanded';

  const zoom = useZoom('weather.zoom');
  const style = { zoom: zoom / 100 };

  const queryKey = ['weather', location, weatherLanguage(language)];

  const { data = null } = useQuery({
    enabled: !preview,
    queryKey,
    queryFn: ({ signal }) => {
      return keepLast(queryKey, fetchWeather(location, language, signal), isOk);
    },
    ...lastAnswer<WeatherResult>(queryKey),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  });

  const loading = !preview && !data;
  const value = data && !preview ? data : SAMPLE;

  const degrees = (kelvin: number) => formatNumber(convertTemperature(kelvin, format), locale);
  const temperature = (kelvin: number) =>
    `${degrees(kelvin)}${temperatureSymbol(format, language)}`;
  const short = (kelvin: number) => `${degrees(kelvin)}${format === 'kelvin' ? '' : '°'}`;

  const shell = cn(
    'weather glass flex cursor-[initial] flex-col text-start select-none page-fade',
    loading && 'skeleton *:invisible',
  );

  if (value.status !== 'ok') {
    return (
      <div data-part="card" className={cn(shell, 'px-5 py-4 text-[14px]')} style={style}>
        <span className="loc">
          {value.status === 'not_found'
            ? t('weather.widget.not_found')
            : t('weather.widget.fetch_error')}
        </span>
      </div>
    );
  }

  const weather = value.data;

  if (layout === 'text') {
    const amounts = { temperature: temperature(weather.temp), high: temperature(weather.temp_max) };

    return (
      <p
        className={cn(
          'weather page-fade m-0 cursor-default text-[20px] leading-[1.4] font-medium select-none first-letter:uppercase',
          loading && 'invisible',
        )}
        style={style}
      >
        {weather.description
          ? t('weather.widget.sentence', { ...amounts, description: weather.description })
          : t('weather.widget.sentence_short', amounts)}
      </p>
    );
  }

  if (layout === 'small') {
    return (
      <div
        data-part="card"
        aria-busy={loading || undefined}
        className={cn(shell, 'px-4 py-2.5')}
        style={style}
      >
        <div data-part="icon" className="weathericon flex items-center gap-2.5">
          <WeatherIcon name={weather.icon} className="size-6" />

          <span data-part="temperature" className="text-[20px] leading-tight font-medium">
            {temperature(weather.temp)}
          </span>
        </div>
      </div>
    );
  }

  const description = (!expanded || details.description) && weather.description;

  return (
    <div
      data-part="card"
      aria-busy={loading || undefined}
      className={cn(shell, 'w-[280px] max-w-full in-data-sized:w-full')}
      style={style}
    >
      <div className="flex flex-col gap-3 p-5">
        <div className="flex flex-col gap-1">
          <span data-part="place" className="loc truncate text-[14px] font-medium">
            {locationName(location)}
          </span>

          <div className="flex items-center justify-between gap-4">
            <span
              data-part="temperature"
              className="-ms-0.5 text-[44px] leading-none font-medium tracking-[-0.02em]"
            >
              {temperature(weather.temp)}
            </span>

            <span data-part="icon" className="weathericon shrink-0">
              <WeatherIcon name={weather.icon} className="block size-12 [stroke-width:1.5]" />
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5 text-[14px] leading-snug">
          {(description || loading) && (
            <span className="inline-block first-letter:uppercase">{description || '-'}</span>
          )}

          <span className="subtitle flex justify-between gap-3 text-glass-muted">
            <span data-part="feels-like">
              {t('weather.widget.feels_like', { amount: short(weather.feels_like) })}
            </span>

            <span className="flex gap-2 whitespace-nowrap tabular-nums">
              <span className="flex items-center gap-0.5">
                <ArrowUpIcon className="size-3.5" />
                <span className="sr-only">{t('weather.widget.high')}</span>
                {short(weather.temp_max)}
              </span>

              <span className="flex items-center gap-0.5">
                <ArrowDownIcon className="size-3.5" />
                <span className="sr-only">{t('weather.widget.low')}</span>
                {short(weather.temp_min)}
              </span>
            </span>
          </span>
        </div>
      </div>

      {expanded && <Expanded weather={weather} />}
      {forecast && <Forecast location={location} temperature={short} preview={preview} />}
    </div>
  );
}

export default WeatherWidget;

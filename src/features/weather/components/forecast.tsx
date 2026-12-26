import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { useLanguage, useT } from '@/lib/i18n';

import { keepLast, lastAnswer } from '@/features/weather/api/last-answers';
import { fetchForecast, weatherLanguage, type ForecastDay } from '@/features/weather/api/weather';
import { WeatherIcon } from '@/features/weather/components/weather-icon';
import type { WeatherLocation } from '@/features/weather/settings';

const SAMPLE_DAYS: ForecastDay[] = [
  { date: '2027-01-04', icon: '01d', description: '', temp_min: 280, temp_max: 287 },
  { date: '2027-01-05', icon: '02d', description: '', temp_min: 279, temp_max: 285 },
  { date: '2027-01-06', icon: '10d', description: '', temp_min: 278, temp_max: 283 },
  { date: '2027-01-07', icon: '03d', description: '', temp_min: 279, temp_max: 284 },
];

type Props = {
  location: WeatherLocation;
  temperature: (kelvin: number) => string;
  preview: boolean;
};

export function Forecast({ location, temperature, preview }: Props) {
  const t = useT();
  const language = useLanguage();

  const queryKey = ['weather', 'forecast', location, weatherLanguage(language)];

  const { data, isPending } = useQuery({
    enabled: !preview,
    queryKey,
    queryFn: ({ signal }) => keepLast(queryKey, fetchForecast(location, language, signal)),
    ...lastAnswer<ForecastDay[]>(queryKey),
    staleTime: 30 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
  });

  const loading = !preview && isPending;
  const days = preview || loading ? SAMPLE_DAYS : data;

  if (!days?.length) {
    return null;
  }

  const weekday = (date: string) => {
    return new Date(`${date}T12:00`).toLocaleDateString(language, { weekday: 'short' });
  };

  return (
    <ul
      data-part="forecast"
      className="m-0 flex list-none justify-between gap-3 border-0 border-t border-solid border-glass-foreground/12 px-5 py-4 text-[14px]"
    >
      {days.map(({ date, icon, description, temp_min, temp_max }) => (
        <li
          key={date}
          className={cn(
            'flex flex-col items-center gap-1 whitespace-nowrap',
            loading && 'invisible',
          )}
        >
          <span className="text-[12px] text-glass-muted">{weekday(date)}</span>
          <WeatherIcon name={icon} className="my-1 size-5" />
          <span className="sr-only">{description}</span>
          <span className="font-medium">
            <span className="sr-only">{t('weather.widget.high')} </span>
            {temperature(temp_max)}
          </span>

          <span className="text-glass-muted">
            <span className="sr-only">{t('weather.widget.low')} </span>
            {temperature(temp_min)}
          </span>
        </li>
      ))}
    </ul>
  );
}

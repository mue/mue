import { API_URL } from '@/config/constants';
import { fetchJSON } from '@/lib/query';

import type { WeatherLocation, WeatherType } from '@/features/weather/settings';

export type WeatherLayout = 'text' | 'small' | 'card';

export function layoutOf(type: WeatherType, forecast: boolean): WeatherLayout {
  if (type === 'sentence') {
    return 'text';
  }

  return type === 'compact' || (type === 'basic' && !forecast) ? 'small' : 'card';
}

export type WeatherData = {
  icon: string;
  description: string;
  temp: number;
  temp_min: number;
  temp_max: number;
  feels_like: number;
  humidity: number;
  wind_speed: number;
  wind_degrees: number;
  cloudiness: number;
  visibility: number;
  pressure: number;
};

export type ForecastDay = {
  date: string;
  icon: string;
  description: string;
  temp_min: number;
  temp_max: number;
};

export type WeatherResult = { status: 'ok'; data: WeatherData } | { status: 'not_found' | 'error' };

type ApiResponse = {
  status?: number;
  weather: { icon: string; description: string }[];
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    feels_like: number;
    humidity: number;
    pressure: number;
  };
  wind: { speed: number; deg: number };
  clouds: { all: number };
  visibility: number;
};

const DEFAULT_LOCATION: WeatherLocation = { name: 'London' };

export const resolveLocation = (location: WeatherLocation | null) => location ?? DEFAULT_LOCATION;

export const locationName = (location: WeatherLocation) => {
  return (location.displayName || location.name).split(',')[0];
};

const API_LANGUAGES: Record<string, string> = { 'zh-CN': 'zh_cn' };
const TRANSLATED = ['bn', 'de', 'en', 'es', 'fr', 'id', 'nl', 'no', 'pt', 'ru', 'tr'];

export function weatherLanguage(language: string) {
  const base = language.split('-')[0]!;

  return API_LANGUAGES[language] ?? (TRANSLATED.includes(base) ? base : 'en');
}

function queryOf(location: WeatherLocation, language: string) {
  const place =
    location.lat && location.lon
      ? `lat=${location.lat}&lon=${location.lon}`
      : `city=${encodeURIComponent(location.displayName || location.name)}`;

  return `${place}&language=${weatherLanguage(language)}`;
}

export async function fetchForecast(
  location: WeatherLocation,
  language: string,
  signal?: AbortSignal,
) {
  const { days } = await fetchJSON<{ days: ForecastDay[] }>(
    `${API_URL}/forecast?${queryOf(location, language)}`,
    { signal },
  );

  return days;
}

export async function fetchWeather(
  location: WeatherLocation,
  language: string,
  signal?: AbortSignal,
): Promise<WeatherResult> {
  try {
    const body = await fetchJSON<ApiResponse>(`${API_URL}/weather?${queryOf(location, language)}`, {
      signal,
    });

    if (body.status === 404) {
      return { status: 'not_found' };
    }

    const data: WeatherData = {
      icon: body.weather[0]!.icon,
      description: body.weather[0]!.description,
      temp: body.main.temp,
      temp_min: body.main.temp_min,
      temp_max: body.main.temp_max,
      feels_like: body.main.feels_like,
      humidity: body.main.humidity,
      wind_speed: body.wind.speed,
      wind_degrees: body.wind.deg,
      cloudiness: body.clouds.all,
      visibility: body.visibility,
      pressure: body.main.pressure,
    };

    return { status: 'ok', data };
  } catch (error) {
    console.error('Fetch Error: ', error);
    return { status: 'error' };
  }
}

export function convertTemperature(kelvin: number, format: string) {
  if (format === 'celsius') {
    return Math.round(kelvin - 273.15);
  }

  if (format === 'fahrenheit') {
    return Math.round((kelvin - 273.15) * 1.8 + 32);
  }

  return Math.round(kelvin);
}

const symbols: Record<string, Record<string, string>> = {
  ar: { celsius: '°س', fahrenheit: '°ف', kelvin: 'ك' },
  fa: { celsius: '°س', fahrenheit: '°ف', kelvin: 'ک' },
  default: { celsius: '°C', fahrenheit: '°F', kelvin: 'K' },
};

export function temperatureSymbol(format: string, language: string) {
  const lang = language.split('-')[0]!;

  return symbols[lang]?.[format] || symbols.default![format] || 'K';
}

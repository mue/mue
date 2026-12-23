import variables from '@/config/variables';
import { getRawSetting, setRawSetting } from '@/lib/settings';

export type WeatherLocation =
  | string
  | { name?: string; displayName?: string; lat?: number; lon?: number };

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

const CACHE_KEY = 'currentWeather';
const CACHE_TTL = 5 * 60 * 1000;

export function parseLocation(stored: string): WeatherLocation {
  try {
    const parsed: unknown = JSON.parse(stored);
    if (parsed && typeof parsed === 'object') return parsed as WeatherLocation;
  } catch {
    return stored || 'London';
  }
  return stored || 'London';
}

export function locationName(location: WeatherLocation) {
  const name =
    typeof location === 'object' ? location.displayName || location.name || '' : location;
  return name.split(',')[0];
}

function weatherUrl(location: WeatherLocation) {
  if (typeof location === 'object' && location.lat && location.lon) {
    return `${variables.constants.API_URL}/weather?lat=${location.lat}&lon=${location.lon}`;
  }
  const city =
    typeof location === 'object' ? location.displayName || location.name || '' : location;
  return `${variables.constants.API_URL}/weather?city=${encodeURIComponent(city)}`;
}

function readCache(url: string): WeatherData | null {
  try {
    const cached = JSON.parse(getRawSetting(CACHE_KEY) ?? 'null');
    if (cached?.url === url && Date.now() - cached.cachedAt < CACHE_TTL) return cached.data;
  } catch {
    return null;
  }
  return null;
}

export async function fetchWeather(location: WeatherLocation): Promise<WeatherResult> {
  const url = weatherUrl(location);
  const cached = readCache(url);
  if (cached) return { status: 'ok', data: cached };

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
    const body: ApiResponse = await response.json();
    if (body.status === 404) return { status: 'not_found' };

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
    setRawSetting(CACHE_KEY, JSON.stringify({ url, cachedAt: Date.now(), data }));
    return { status: 'ok', data };
  } catch (error) {
    console.error('Fetch Error: ', error);
    return { status: 'error' };
  }
}

export function convertTemperature(kelvin: number, format: string) {
  if (format === 'celsius') return Math.round(kelvin - 273.15);
  if (format === 'fahrenheit') return Math.round((kelvin - 273.15) * 1.8 + 32);
  return Math.round(kelvin);
}

const symbols: Record<string, Record<string, string>> = {
  ar: { celsius: '°س', fahrenheit: '°ف', kelvin: 'ك' },
  fa: { celsius: '°س', fahrenheit: '°ف', kelvin: 'ک' },
  default: { celsius: '°C', fahrenheit: '°F', kelvin: 'K' },
};

export function temperatureSymbol(format: string, language: string) {
  const lang = language.split('_')[0]!;
  return symbols[lang]?.[format] || symbols.default![format] || 'K';
}

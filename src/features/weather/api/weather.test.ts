import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  convertTemperature,
  fetchWeather,
  locationName,
  parseLocation,
  temperatureSymbol,
} from '@/features/weather/api/weather';
import { clearSettings, setRawSetting } from '@/lib/settings';

const body = {
  weather: [{ icon: '10d', description: 'light rain' }],
  main: {
    temp: 283.15,
    temp_min: 280,
    temp_max: 285,
    feels_like: 281,
    humidity: 80,
    pressure: 1012,
  },
  wind: { speed: 4.1, deg: 220 },
  clouds: { all: 75 },
  visibility: 10000,
};

const respond = (value: unknown, ok = true) =>
  vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => value });

beforeEach(() => clearSettings());
afterEach(() => vi.unstubAllGlobals());

describe('temperatures', () => {
  it('converts from kelvin', () => {
    expect(convertTemperature(283.15, 'celsius')).toBe(10);
    expect(convertTemperature(283.15, 'fahrenheit')).toBe(50);
    expect(convertTemperature(283.15, 'kelvin')).toBe(283);
  });

  it('uses localised symbols', () => {
    expect(temperatureSymbol('celsius', 'en_GB')).toBe('°C');
    expect(temperatureSymbol('fahrenheit', 'ar')).toBe('°ف');
    expect(temperatureSymbol('unknown', 'en_GB')).toBe('K');
  });
});

describe('locations', () => {
  it('reads 7.x plain strings and location objects', () => {
    expect(parseLocation('')).toBe('London');
    expect(parseLocation('Paris')).toBe('Paris');
    expect(
      locationName(parseLocation('{"displayName":"Leeds, England","lat":53.8,"lon":-1.5}')),
    ).toBe('Leeds');
  });
});

describe('fetchWeather', () => {
  it('queries by coordinates and caches the result for five minutes', async () => {
    const fetch = respond(body);
    vi.stubGlobal('fetch', fetch);
    const location = { name: 'Leeds', lat: 53.8, lon: -1.5 };

    const first = await fetchWeather(location);
    const second = await fetchWeather(location);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toMatch(/\/weather\?lat=53.8&lon=-1.5$/);
    expect(first).toEqual(second);
    expect(first).toMatchObject({ status: 'ok', data: { temp: 283.15, wind_degrees: 220 } });
  });

  it('refetches for another location or an old cache entry', async () => {
    setRawSetting('currentWeather', JSON.stringify({ data: { done: true }, cachedAt: Date.now() }));
    const fetch = respond(body);
    vi.stubGlobal('fetch', fetch);
    await fetchWeather('Paris');
    await fetchWeather('Rome');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]![0]).toMatch(/city=Rome$/);
  });

  it('reports not found and failures', async () => {
    vi.stubGlobal('fetch', respond({ status: 404 }));
    expect(await fetchWeather('Nowhere')).toEqual({ status: 'not_found' });
    vi.stubGlobal('fetch', respond({}, false));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await fetchWeather('Elsewhere')).toEqual({ status: 'error' });
  });
});

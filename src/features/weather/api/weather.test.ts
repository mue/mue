import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  convertTemperature,
  fetchForecast,
  fetchWeather,
  locationName,
  resolveLocation,
  temperatureSymbol,
} from '@/features/weather/api/weather';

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

const respond = (value: unknown, ok = true) => {
  return vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => value });
};

afterEach(() => vi.unstubAllGlobals());

describe('temperatures', () => {
  it('converts from kelvin', () => {
    expect(convertTemperature(283.15, 'celsius')).toBe(10);
    expect(convertTemperature(283.15, 'fahrenheit')).toBe(50);
    expect(convertTemperature(283.15, 'kelvin')).toBe(283);
  });

  it('uses localised symbols', () => {
    expect(temperatureSymbol('celsius', 'en-GB')).toBe('°C');
    expect(temperatureSymbol('fahrenheit', 'ar')).toBe('°ف');
    expect(temperatureSymbol('unknown', 'en-GB')).toBe('K');
  });
});

describe('locations', () => {
  it('defaults to London and shortens display names', () => {
    expect(resolveLocation(null)).toEqual({ name: 'London' });
    expect(locationName({ name: 'Leeds', displayName: 'Leeds, England' })).toBe('Leeds');
  });
});

describe('fetchWeather', () => {
  it('queries by coordinates, or by name without them', async () => {
    const fetch = respond(body);

    vi.stubGlobal('fetch', fetch);

    const result = await fetchWeather({ name: 'Leeds', lat: 53.8, lon: -1.5 });

    await fetchWeather({ name: 'Rome' });

    expect(fetch.mock.calls[0]![0]).toMatch(/\/weather\?lat=53.8&lon=-1.5$/);
    expect(fetch.mock.calls[1]![0]).toMatch(/city=Rome$/);
    expect(result).toMatchObject({ status: 'ok', data: { temp: 283.15, wind_degrees: 220 } });
  });

  it('asks for the coming days of the same place', async () => {
    const days = [
      { date: '2027-01-04', icon: '01d', description: '', temp_min: 280, temp_max: 287 },
    ];
    const fetch = respond({ days });

    vi.stubGlobal('fetch', fetch);

    expect(await fetchForecast({ name: 'Leeds', lat: 53.8, lon: -1.5 })).toEqual(days);
    expect(fetch.mock.calls[0]![0]).toMatch(/\/forecast\?lat=53.8&lon=-1.5$/);
  });

  it('reports not found and failures', async () => {
    vi.stubGlobal('fetch', respond({ status: 404 }));
    expect(await fetchWeather({ name: 'Nowhere' })).toEqual({ status: 'not_found' });
    vi.stubGlobal('fetch', respond({}, false));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await fetchWeather({ name: 'Elsewhere' })).toEqual({ status: 'error' });
  });
});

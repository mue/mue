export type WeatherLocation = { name: string; displayName?: string; lat?: number; lon?: number };

export type WeatherType = 'basic' | 'standard' | 'expanded' | 'custom';

export const weatherSettings = {
  enabled: false,
  zoom: 100,
  type: 'standard' as WeatherType,
  location: null as WeatherLocation | null,
  tempFormat: 'celsius' as 'celsius' | 'fahrenheit' | 'kelvin',
  extraInfo: {
    showLocation: true,
    description: false,
    cloudiness: false,
    humidity: false,
    visibility: false,
    windSpeed: false,
    windDirection: false,
    atmosphericPressure: false,
  },
};

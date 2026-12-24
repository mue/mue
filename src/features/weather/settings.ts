import { widgetAppearance } from '@/features/widgets/appearance';

export type WeatherLocation = { name: string; displayName?: string; lat?: number; lon?: number };

export type WeatherType = 'basic' | 'standard' | 'expanded' | 'compact' | 'sentence';

export const weatherSettings = {
  enabled: false,
  zoom: 100,
  type: 'standard' as WeatherType,
  location: null as WeatherLocation | null,
  tempFormat: 'celsius' as 'celsius' | 'fahrenheit' | 'kelvin',
  forecast: false,
  details: {
    description: true,
    cloudiness: true,
    humidity: true,
    visibility: true,
    windSpeed: true,
    atmosphericPressure: true,
  },
  ...widgetAppearance,
};

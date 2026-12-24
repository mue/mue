import { CloudIcon } from 'lucide-react';

import { weatherSettings } from '@/features/weather/settings';
import { defineWidget } from '@/features/widgets/define';

export const weatherWidget = defineWidget({
  icon: CloudIcon,
  title: 'weather.settings.title',
  about: 'weather.settings.about',
  category: 'time_weather',
  place: { anchor: 'bottom-right', x: 16, y: 16 },
  needsInternet: true,
  defaults: weatherSettings,
  sharing: {
    zoom: 'look',
    type: 'look',
    location: 'private',
    tempFormat: 'look',
    extraInfo: 'look',
  },
  choices: {
    type: ['basic', 'standard', 'expanded', 'custom'],
    tempFormat: ['celsius', 'fahrenheit', 'kelvin'],
  },
});

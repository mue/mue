import { CloudIcon } from 'lucide-react';

import { weatherSettings } from '@/features/weather/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const weatherWidget = defineWidget({
  icon: CloudIcon,
  title: 'weather.settings.title',
  category: 'time_weather',
  place: { anchor: 'bottom-right', x: 16, y: 16 },
  needsInternet: true,
  boxed: ({ type }) => type === 'sentence',
  defaults: weatherSettings,
  sharing: {
    zoom: 'look',
    type: 'look',
    location: 'private',
    tempFormat: 'look',
    forecast: 'look',
    details: 'look',
    ...appearanceSharing,
  },
  choices: {
    type: ['basic', 'standard', 'expanded', 'compact', 'sentence'],
    tempFormat: ['celsius', 'fahrenheit', 'kelvin'],
    ...appearanceChoices,
  },
});

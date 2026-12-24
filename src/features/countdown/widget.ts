import { HourglassIcon } from 'lucide-react';

import { countdownSettings } from '@/features/countdown/settings';
import { defineWidget } from '@/features/widgets/define';

export const countdownWidget = defineWidget({
  icon: HourglassIcon,
  title: 'countdown.settings.title',
  about: 'countdown.settings.about',
  category: 'time_weather',
  kind: 'card',
  place: { anchor: 'left', x: 16, y: 0 },
  resizableWidth: true,
  defaults: countdownSettings,
  sharing: {
    zoom: 'look',
    name: 'content',
    date: 'content',
    time: 'content',
    yearly: 'content',
    style: 'look',
    seconds: 'look',
    after: 'look',
  },
  choices: { style: ['card', 'plain'], after: ['count', 'hide'] },
  nameOf: ({ name }) => name,
  startsEmpty: () => true,
});

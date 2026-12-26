import { HourglassIcon } from 'lucide-react';

import { isRealDate } from '@/features/countdown/remaining';
import { countdownSettings } from '@/features/countdown/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const countdownWidget = defineWidget({
  icon: HourglassIcon,
  title: 'countdown.settings.title',
  category: 'time_weather',
  kind: 'card',
  place: { anchor: 'left', x: 16, y: 0 },
  resizableWidth: true,
  boxed: ({ style }) => style === 'plain',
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
    ...appearanceSharing,
  },
  choices: { style: ['card', 'plain'], after: ['count', 'hide'], ...appearanceChoices },
  complete: (settings) => ({
    ...settings,
    date: isRealDate(String(settings.date)) ? settings.date : '',
    time: TIME.test(String(settings.time)) ? settings.time : '',
  }),
  nameOf: ({ name }) => name,
  startsEmpty: () => true,
});

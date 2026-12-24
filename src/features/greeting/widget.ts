import { HandIcon } from 'lucide-react';

import { greetingSettings } from '@/features/greeting/settings';
import { defineWidget } from '@/features/widgets/define';

export const greetingWidget = defineWidget({
  icon: HandIcon,
  title: 'greeting.settings.title',
  about: 'greeting.settings.about',
  category: 'text',
  resizableWidth: true,
  defaults: greetingSettings,
  sharing: {
    zoom: 'look',
    name: 'private',
    defaultMessage: 'look',
    events: 'look',
    customEvents: 'private',
    birthday: 'private',
    font: 'look',
    colour: 'look',
  },
});

import { HandIcon } from 'lucide-react';

import { greetingSettings } from '@/features/greeting/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const greetingWidget = defineWidget({
  icon: HandIcon,
  title: 'greeting.settings.title',
  category: 'text',
  resizableWidth: true,
  choices: appearanceChoices,
  boxed: true,
  defaults: greetingSettings,
  sharing: {
    zoom: 'look',
    name: 'private',
    defaultMessage: 'look',
    messages: 'content',
    events: 'look',
    customEvents: 'private',
    birthday: 'private',
    ...appearanceSharing,
  },
});

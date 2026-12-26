import { ListChecksIcon } from 'lucide-react';

import { todoSettings } from '@/features/todo/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const todoWidget = defineWidget({
  icon: ListChecksIcon,
  title: 'todo.settings.title',
  sample: (t) => ({
    items: [
      { id: '1', value: t('todo.settings.sample.first'), done: false },
      { id: '2', value: t('todo.settings.sample.second'), done: false },
      { id: '3', value: t('todo.settings.sample.third'), done: true },
    ],
  }),
  category: 'text',
  kind: 'card',
  place: { anchor: 'top-left', x: 16, y: 80 },
  resizableWidth: true,
  defaults: todoSettings,
  sharing: {
    zoom: 'look',
    show: 'look',
    keepOpen: 'look',
    hover: 'look',
    name: 'content',
    items: 'private',
    hideCompleted: 'look',
    ...appearanceSharing,
  },
  choices: { show: ['page', 'button'], ...appearanceChoices },
  nameOf: ({ name }) => name,
});

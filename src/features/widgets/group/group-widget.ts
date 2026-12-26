import { GroupIcon } from 'lucide-react';

import { defineWidget } from '@/features/widgets/registry/define-widget';

export const groupSettings = {
  description: '',
  descriptionSide: 'top' as 'top' | 'bottom' | 'left' | 'right',
  background: 'glass' as 'glass' | 'colour' | 'none',
  colour: '#1f2937',
  direction: 'column' as 'column' | 'row',
};

export const groupWidget = defineWidget({
  icon: GroupIcon,
  title: 'group.settings.title',
  about: 'group.settings.about',
  category: 'custom',
  defaults: groupSettings,
  sharing: {
    description: 'content',
    descriptionSide: 'look',
    background: 'look',
    colour: 'look',
    direction: 'look',
  },
  choices: {
    descriptionSide: ['top', 'bottom', 'left', 'right'],
    background: ['glass', 'colour', 'none'],
    direction: ['column', 'row'],
  },
  nameOf: ({ description }) => description,
  startsEmpty: () => true,
});

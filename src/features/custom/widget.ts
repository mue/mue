import { BlocksIcon } from 'lucide-react';

import { customSettings } from '@/features/custom/settings';
import { defineWidget } from '@/features/widgets/define';

export const customWidget = defineWidget({
  icon: BlocksIcon,
  title: 'custom.settings.title',
  about: 'custom.settings.summary',
  category: 'custom',
  kind: 'card',
  place: { anchor: 'left', x: 16, y: 0 },
  resizableWidth: true,
  needsRecipe: true,
  defaults: customSettings,
  sharing: {
    recipe: 'content',
    options: 'content',
    name: 'content',
    card: 'look',
    zoom: 'look',
  },
  choices: { card: ['auto', 'glass', 'plain'] },
  nameOf: ({ name }) => name,
});

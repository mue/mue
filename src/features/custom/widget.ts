import { BlocksIcon } from 'lucide-react';

import { customSettings } from '@/features/custom/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const customWidget = defineWidget({
  icon: BlocksIcon,
  title: 'custom.settings.title',
  category: 'custom',
  kind: 'card',
  place: { anchor: 'left', x: 16, y: 0 },
  resizableWidth: true,
  needsRecipe: true,
  boxed: ({ card }) => card === 'plain',
  defaults: customSettings,
  sharing: {
    recipe: 'content',
    options: 'content',
    saved: 'private',
    name: 'content',
    card: 'look',
    zoom: 'look',
    ...appearanceSharing,
  },
  choices: { card: ['auto', 'glass', 'plain'], ...appearanceChoices },
  nameOf: ({ name }) => name,
});

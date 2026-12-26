import { SearchIcon } from 'lucide-react';

import { searchSettings } from '@/features/search/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const searchWidget = defineWidget({
  icon: SearchIcon,
  title: 'search.settings.title',
  category: 'search_links',
  place: { anchor: 'top-left', x: 16, y: 16 },
  resizableWidth: true,
  choices: appearanceChoices,
  defaults: searchSettings,
  sharing: {
    zoom: 'look',
    voice: 'look',
    focus: 'look',
    placeholder: 'content',
    button: 'look',
    sums: 'look',
    newTab: 'look',
    engine: 'private',
    customUrl: 'private',
    ...appearanceSharing,
  },
});

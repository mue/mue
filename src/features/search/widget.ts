import { SearchIcon } from 'lucide-react';

import { searchSettings } from '@/features/search/settings';
import { defineWidget } from '@/features/widgets/define';

export const searchWidget = defineWidget({
  icon: SearchIcon,
  title: 'search.settings.title',
  about: 'search.settings.about',
  category: 'search_links',
  place: { anchor: 'top-left', x: 16, y: 16 },
  resizableWidth: true,
  defaults: searchSettings,
  sharing: { zoom: 'look', voice: 'look', focus: 'look' },
});

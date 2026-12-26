import { publicSiteOf } from '@mue/widget-kit/setup';
import { NewspaperIcon } from 'lucide-react';

import { newsSettings, type NewsFeed } from '@/features/news/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const newsWidget = defineWidget({
  icon: NewspaperIcon,
  title: 'news.settings.title',
  category: 'text',
  kind: 'card',
  place: { anchor: 'right', x: 16, y: 0 },
  resizableWidth: true,
  choices: appearanceChoices,
  defaults: newsSettings,
  sharing: {
    zoom: 'look',
    name: 'content',
    feeds: 'content',
    count: 'look',
    images: 'look',
    ...appearanceSharing,
  },
  ranges: { count: [1, 12] },
  complete: (settings) => ({
    ...settings,
    feeds: (settings.feeds as Partial<NewsFeed>[])
      .filter(({ url }) => url && publicSiteOf(url))
      .map(({ url, title }) => ({ url, title: title || new URL(url!).hostname })),
  }),
  nameOf: ({ name }) => name,
});

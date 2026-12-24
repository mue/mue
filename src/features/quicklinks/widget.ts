import { LinkIcon } from 'lucide-react';

import type { QuickLinkGroup } from '@/features/quicklinks/api/groups-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { quicklinksSettings } from '@/features/quicklinks/settings';
import { defineWidget } from '@/features/widgets/define';

export const quicklinksWidget = defineWidget({
  icon: LinkIcon,
  title: 'quicklinks.settings.title',
  about: 'quicklinks.settings.about',
  sample: () => ({
    zoom: 130,
    links: ['Mail', 'Books', 'Recipes', 'Football'].map((name) => ({
      key: name,
      name,
      url: 'https://example.com',
      iconType: 'letter',
    })),
  }),
  category: 'search_links',
  resizableWidth: true,
  defaults: quicklinksSettings,
  sharing: {
    zoom: 'look',
    show: 'look',
    pinned: 'look',
    hover: 'look',
    links: 'content',
    appLinks: 'private',
    groups: 'content',
    style: 'look',
    tooltip: 'look',
    newTab: 'look',
    layout: 'look',
    gridColumns: 'look',
    gridRows: 'look',
    grouping: 'look',
    bookmarkSync: 'private',
  },
  choices: {
    show: ['page', 'button'],
    style: ['card', 'icon', 'text_only', 'metro'],
    layout: ['flex', 'grid', 'compact'],
    gridColumns: ['auto', '2', '3', '4', '5', '6'],
    gridRows: ['auto', '2', '3', '4'],
  },
  lists: {
    links: { name: '', url: '', icon: '', iconType: '', groupId: '' },
    groups: { id: '', name: '' },
  },
  complete: (settings) => {
    const groups = (settings.groups as QuickLinkGroup[]).map(({ id }) => id);

    const links = (settings.links as QuickLink[]).map((link, index) => ({
      iconType: link.icon ? 'custom_url' : 'auto',
      ...link,
      groupId: link.groupId && groups.includes(link.groupId) ? link.groupId : null,
      key: link.key ?? `link-${index}`,
      order: index,
    }));

    return { ...settings, links };
  },
  startsEmpty: ({ links }) => !Array.isArray(links) || links.length === 0,
});

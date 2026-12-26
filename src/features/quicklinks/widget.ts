import { publicSiteOf } from '@mue/widget-kit/setup';
import { LinkIcon } from 'lucide-react';

import type { QuickLinkGroup } from '@/features/quicklinks/api/links/groups-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { quicklinksSettings } from '@/features/quicklinks/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

const LONGEST_EMOJI = 16;
const DRAWN_ON_CARDS = ['metro', 'tile', 'hexagon'];

const siteName = (url: string) => new URL(url).hostname.replace(/^www\./, '');

function cleanIcon({ icon = '', iconType }: Partial<QuickLink>) {
  if (iconType === 'letter') {
    return { icon: '', iconType };
  }

  if (iconType === 'emoji' && icon && icon.length <= LONGEST_EMOJI) {
    return { icon, iconType };
  }

  return iconType !== 'emoji' && publicSiteOf(icon.trim())
    ? { icon: icon.trim(), iconType: 'custom_url' }
    : { icon: '', iconType: 'auto' };
}

export const quicklinksWidget = defineWidget({
  icon: LinkIcon,
  title: 'quicklinks.settings.title',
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
  boxed: ({ show, style }) => show !== 'button' && !DRAWN_ON_CARDS.includes(String(style)),
  defaults: quicklinksSettings,
  sharing: {
    zoom: 'look',
    show: 'look',
    keepOpen: 'look',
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
    grouped: 'look',
    groupStyle: 'look',
    syncBookmarks: 'private',
    source: 'private',
    bookmarkFolder: 'private',
    ...appearanceSharing,
  },
  choices: {
    show: ['page', 'button'],
    source: ['links', 'bookmarks', 'top_sites'],
    style: ['card', 'icon', 'text_only', 'metro', 'tile', 'hexagon'],
    groupStyle: ['headings', 'folders'],
    layout: ['flex', 'grid', 'compact'],
    gridColumns: ['auto', '2', '3', '4', '5', '6'],
    gridRows: ['auto', '2', '3', '4'],
    ...appearanceChoices,
  },
  lists: {
    links: { name: '', url: '', icon: '', iconType: '', groupId: '' },
    groups: { id: '', name: '' },
  },
  complete: (settings) => {
    const groups = (settings.groups as Partial<QuickLinkGroup>[])
      .filter(({ id }) => id)
      .map(({ name = '', ...group }) => ({ ...group, name }));

    const links = (settings.links as Partial<QuickLink>[])
      .filter(({ url }) => url && publicSiteOf(url))
      .map((link, index) => ({
        ...link,
        ...cleanIcon(link),
        name: link.name?.trim() || siteName(link.url!),
        groupId: groups.some(({ id }) => id === link.groupId) ? link.groupId : null,
        key: link.key ?? `link-${index}`,
        order: index,
      }));

    return { ...settings, groups, links };
  },
  startsEmpty: ({ links }) => !Array.isArray(links) || links.length === 0,
});

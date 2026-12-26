import type { LinkSource } from '@/features/quicklinks/api/browser/browser-links';
import type { QuickLinkGroup } from '@/features/quicklinks/api/links/groups-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { widgetAppearance } from '@/features/widgets/appearance';

export const quicklinksSettings = {
  enabled: false,
  zoom: 100,
  show: 'page' as 'page' | 'button',
  keepOpen: false,
  hover: false,
  links: [] as QuickLink[],
  appLinks: [] as QuickLink[],
  groups: [] as QuickLinkGroup[],
  style: 'icon',
  tooltip: true,
  newTab: false,
  layout: 'flex',
  gridColumns: 'auto',
  gridRows: 'auto',
  grouped: false,
  groupStyle: 'headings' as 'headings' | 'folders',
  syncBookmarks: false,
  source: 'links' as LinkSource,
  bookmarkFolder: '',
  ...widgetAppearance,
};

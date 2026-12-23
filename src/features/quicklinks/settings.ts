import type { QuickLinkGroup } from '@/features/quicklinks/api/groups-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';

export const quicklinksSettings = {
  enabled: false,
  zoom: 100,
  show: 'page' as 'page' | 'button',
  pinned: false,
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
  grouping: { enabled: false, showHeaders: true, collapsible: true },
  bookmarkSync: {
    enabled: false,
    folderId: null as string | null,
    direction: 'import_only' as 'import_only' | 'two_way',
    lastSync: null as number | null,
  },
};

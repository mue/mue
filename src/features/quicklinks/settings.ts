import type { QuickLink } from '@/features/quicklinks/api/types';
import type { QuickLinkGroup } from '@/features/quicklinks/api/groups-utils';

export const quicklinksSettings = {
  enabled: false,
  zoom: 100,
  links: [] as QuickLink[],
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

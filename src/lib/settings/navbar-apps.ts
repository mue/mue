import { schema, type Settings } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';

import type { QuickLink } from '@/features/quicklinks/api/types';
import { upgradeLinks } from '@/features/quicklinks/api/upgrade-links';
import { edgesOf } from '@/features/widgets/api/geometry';
import { widgetSettings, type Position, type WidgetItem } from '@/features/widgets/settings';

type Apps = { enabled?: boolean; pinned?: boolean; links?: QuickLink[] };
type Navbar = Partial<Settings['navbar']> & { apps?: Apps };

const APPS_ID = 'quicklinks-apps';
const GAP = 8;
const PADDING = 24;
const ICON = 19.2;

function besideNavbar(
  { zoom = 100, maximise = true, refresh = true }: Navbar,
  background: boolean,
  { anchor, x, y }: Position,
): Position {
  const button = PADDING + ICON * (zoom / 100);
  const buttons = Number(maximise && background) + Number(refresh);
  const taken = buttons * (button + GAP);
  const offset = edgesOf(anchor)[0] === 'middle' && buttons ? (taken + button + GAP) / 2 : taken;

  return { anchor, x: Math.round(x + offset), y };
}

export function moveNavbarApps(values: StoredValues): StoredValues {
  const { apps, ...navbar } = (values['settings:navbar'] ?? {}) as Navbar;

  if (!apps) {
    return {};
  }

  const saved = Array.isArray(apps.links) ? apps.links.filter((link) => link?.url) : [];
  const moved: StoredValues = { 'settings:navbar': navbar };

  if (!saved.length) {
    return moved;
  }

  const links = upgradeLinks(
    saved.map((link, index) => ({ ...link, key: link.key ?? `${index}` })),
  );

  if (!apps.enabled) {
    const quicklinks = (values['settings:quicklinks'] ?? {}) as Partial<Settings['quicklinks']>;

    moved['settings:quicklinks'] = {
      ...quicklinks,
      appLinks: [...(quicklinks.appLinks ?? []), ...links],
    };

    return moved;
  }

  const widgets = (values['settings:widgets'] ?? {}) as Partial<Settings['widgets']>;
  const items = widgets.items ?? widgetSettings.items;
  const controls = { ...widgetSettings.controls, ...widgets.controls };
  const background = values['settings:background'] as Partial<Settings['background']> | undefined;

  const button: WidgetItem = {
    id: APPS_ID,
    type: 'quicklinks',
    position: besideNavbar(navbar, background?.enabled ?? true, controls.navbar),
    width: null,
    height: null,
    settings: {
      ...schema.quicklinks,
      enabled: true,
      show: 'button',
      pinned: apps.pinned ?? false,
      links,
      style: 'card',
      layout: 'grid',
      gridColumns: '4',
      zoom: navbar.zoom ?? 100,
    },
  };

  moved['settings:widgets'] = {
    ...widgets,
    items: [...items.filter(({ id }) => id !== APPS_ID), button],
  };

  return moved;
}

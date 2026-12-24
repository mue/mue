import { readItems, type SetupWidget } from '@mue/widget-kit/setup';

import { getSetting } from '@/lib/settings';

import { packId, packName, useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { addWidgets } from '@/features/setups/api/add-widgets';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { widgetUndo } from '@/features/widgets/editor/undo';
import type { GalleryEntry } from '@/features/widgets/gallery/entries';

const widgetIds = () => getSetting('widgets.items').map(({ id }) => id);

function addToPage(widgets: SetupWidget[]) {
  const before = new Set(widgetIds());

  widgetUndo.run(() => addWidgets(widgets));
  return widgetIds().find((id) => !before.has(id)) ?? '';
}

function entryFor(item: MarketplaceItem & { items?: unknown }): GalleryEntry[] {
  if (item.type !== 'widget') {
    return [];
  }

  const { items } = readItems(item.items, setupDefinitions);

  if (!items.length) {
    return [];
  }

  const name = packName(item);

  return [
    {
      id: packId(item),
      name,
      about: item.description ?? '',
      category: 'custom',
      picture: <SetupPreview setup={{ v: 1, widgets: items }} label={name} className="h-32" />,
      add: () => addToPage(items),
    },
  ];
}

export const useLibraryEntries = () => useInstalled().flatMap(entryFor);

import { readItems, type SetupWidget } from '@mue/widget-kit/setup';

import { getSetting } from '@/lib/settings';

import { packId, packName, useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { addWidgets } from '@/features/setups/api/add-widgets';
import { cleanWidgets, completeSettings, typeOf } from '@/features/setups/api/clean';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { widgetUndo } from '@/features/widgets/editor/undo';
import type { GalleryEntry } from '@/features/widgets/gallery/entries';
import { SamplePicture } from '@/features/widgets/gallery/widget-picture';

const widgetIds = () => getSetting('widgets.items').map(({ id }) => id);

export function addToPage(widgets: SetupWidget[]) {
  const before = new Set(widgetIds());

  widgetUndo.run(() => addWidgets(widgets));
  return widgetIds().find((id) => !before.has(id)) ?? '';
}

function entryFor(item: MarketplaceItem & { items?: unknown }): GalleryEntry[] {
  if (item.type !== 'widget') {
    return [];
  }

  const { value: items } = cleanWidgets(readItems(item.items, setupDefinitions).items);

  const [first] = items;

  if (!first) {
    return [];
  }

  const name = packName(item);

  return [
    {
      id: packId(item),
      name,
      about: item.description,
      category: 'custom',
      picture: <SamplePicture type={typeOf(first)} settings={completeSettings(first)} />,
      add: (added) => added(addToPage(items)),
    },
  ];
}

export const useLibraryEntries = () => useInstalled().flatMap(entryFor);

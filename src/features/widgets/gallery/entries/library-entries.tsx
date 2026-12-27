import { readItems, type SetupWidget } from '@mue/widget-kit/setup';

import { packId, useInstalled } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { addWidgets } from '@/features/setups/api/apply/add-widgets';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanWidgets, completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import type { GalleryEntry } from '@/features/widgets/gallery/entries/entries';
import { SamplePicture } from '@/features/widgets/gallery/entries/widget-picture';

export const addToPage = (widgets: SetupWidget[]) => {
  return widgetUndo.run(() => addWidgets(widgets).id);
};

function entryFor(item: MarketplaceItem & { items?: unknown }): GalleryEntry[] {
  if (item.type !== 'widget') {
    return [];
  }

  const { value: items } = cleanWidgets(readItems(item.items, setupDefinitions).items);

  const [first] = items;

  if (!first) {
    return [];
  }

  const name = packTitle(item);

  return [
    {
      id: packId(item),
      name,
      keywords: item.description,
      category: 'custom',
      picture: <SamplePicture type={typeOf(first)} settings={completeSettings(first)} />,
      add: (added) => added(addToPage(items)),
    },
  ];
}

export const useLibraryEntries = () => useInstalled().flatMap(entryFor);

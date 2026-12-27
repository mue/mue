import { readItems } from '@mue/widget-kit/setup';
import { useDeferredValue } from 'react';

import { setSetupDialog } from '@/lib/ui';

import { addRecipe } from '@/features/custom/api/packs';
import { contactsOf } from '@/features/custom/api/receive';
import { recipeOf } from '@/features/custom/api/recipe';
import { install } from '@/features/marketplace/api/install/install';
import {
  useNewestWidgets,
  type NewestWidget,
} from '@/features/marketplace/hooks/use-newest-widgets';
import { getLibrary, packId, packName } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanWidgets, completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { postEvent } from '@/features/stats/api/stats';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import type { GalleryEntry } from '@/features/widgets/gallery/entries/entries';
import { addToPage } from '@/features/widgets/gallery/entries/library-entries';
import {
  RecipeSamplePicture,
  SamplePicture,
} from '@/features/widgets/gallery/entries/widget-picture';
import { WIDGET_CATEGORIES } from '@/features/widgets/registry/define-widget';

const categoryOf = (gallery?: string) => {
  return WIDGET_CATEGORIES.find((category) => category === gallery) ?? 'custom';
};

const isInstalled = (item: MarketplaceItem) => {
  return getLibrary().installed.some((pack) => packId(pack) === packId(item));
};

function adding(item: MarketplaceItem, place: () => string): GalleryEntry['add'] {
  return (added) => {
    const isNew = !isInstalled(item);

    if (isNew && contactsOf(item).length > 0) {
      setSetupDialog({ kind: 'widget', pack: item, onAdded: added });
      return;
    }

    if (isNew) {
      install('widget', item);
      postEvent('marketplace', 'Install');
    }

    added(place());
  };
}

function quietly(settings: Record<string, unknown>) {
  const links = settings.links as QuickLink[] | undefined;

  return links
    ? { ...settings, links: links.map((link) => ({ ...link, iconType: 'letter' })) }
    : settings;
}

function entryFor({ item, gallery, sample }: NewestWidget): GalleryEntry[] {
  const name = packTitle(item);
  const recipe = recipeOf(item);

  const about = {
    name,
    keywords: [packName(item), item.description, item.author].filter(Boolean).join(' '),
    category: categoryOf(gallery),
  };

  if (recipe) {
    return [
      {
        ...about,
        id: `custom:${packId(item)}`,
        picture: <RecipeSamplePicture recipe={recipe} title={name} sample={sample} />,
        add: adding(item, () => widgetUndo.run(() => addRecipe(packId(item)))),
      },
    ];
  }

  const { value: items } = cleanWidgets(readItems(item.items, setupDefinitions).items);
  const [first] = items;

  return first
    ? [
        {
          ...about,
          id: packId(item),
          picture: (
            <SamplePicture type={typeOf(first)} settings={quietly(completeSettings(first))} />
          ),
          add: adding(item, () => addToPage(items)),
        },
      ]
    : [];
}

export function useNewestEntries() {
  const { entries, loading } = useNewestWidgets();
  const shown = useDeferredValue(entries);

  return { entries: shown.flatMap(entryFor), loading: loading || shown !== entries };
}

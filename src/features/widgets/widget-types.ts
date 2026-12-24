import type { LucideIcon } from 'lucide-react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import { useLanguage, useT, type TranslationKey } from '@/lib/i18n';
import { settingsStore, useSetting, type Settings } from '@/lib/settings';

import { bundledPacks } from '@/features/custom/api/bundled';
import { isRecipePack, recipeName } from '@/features/custom/api/packs';
import { packId, packName, useLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { useShownWidgets } from '@/features/widgets/api/items';
import { WIDGET_CATEGORIES, type Definition } from '@/features/widgets/define';
import { WIDGET_TYPES, WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import type { WidgetItem } from '@/features/widgets/settings';

export type WidgetChoice = {
  id: string;
  type: WidgetType;
  variant?: string;
  recipe?: string;
  icon: LucideIcon;
  recipeIcon?: string;
  title: TranslationKey;
  about?: TranslationKey;
  name?: string;
  description?: string;
  category: (typeof WIDGET_CATEGORIES)[number];
};

const CHOICES = WIDGET_TYPES.flatMap((type): WidgetChoice[] => {
  const definition: Definition = WIDGETS[type];
  const { icon, title, about, category, needsRecipe, variants = {} } = definition;

  if (needsRecipe) {
    return [];
  }

  return [
    { id: type, type, icon, title, about, category },
    ...Object.entries(variants).map(([id, variant]) => ({
      id,
      type,
      variant: id,
      icon: variant.icon,
      title: variant.title,
      about: variant.about,
      category: variant.category,
    })),
  ];
});

const WIDGET_CHOICES = WIDGET_CATEGORIES.map((category) => ({
  category,
  choices: CHOICES.filter((choice) => choice.category === category),
}));

const recipeChoice = (pack: MarketplaceItem): WidgetChoice => ({
  id: `custom:${packId(pack)}`,
  type: 'custom',
  recipe: packId(pack),
  icon: WIDGETS.custom.icon,
  recipeIcon: pack.icon,
  title: WIDGETS.custom.title,
  name: packName(pack),
  description: pack.description,
  category: WIDGETS.custom.category,
});

export function useWidgetChoices() {
  useLanguage();

  const installed = useLibrary(useShallow((library) => library.installed.filter(isRecipePack)));
  const packs = [...bundledPacks(), ...installed];

  return WIDGET_CHOICES.map(({ category, choices }) => ({
    category,
    choices:
      category === WIDGETS.custom.category ? [...choices, ...packs.map(recipeChoice)] : choices,
  }));
}

const settingsOf = (state: Settings, { type, settings }: WidgetItem) => settings ?? state[type];

const describe = (state: Settings, item: WidgetItem) => {
  const { title, nameOf, titleOf } = WIDGETS[item.type];
  const settings = settingsOf(state, item);

  return [String(nameOf?.(settings) || ''), titleOf?.(settings) ?? title] as const;
};

export function useWidgetNames() {
  const t = useT();
  const all = useSetting('widgets.items');
  const shown = useShownWidgets();

  const described = useStore(
    settingsStore,
    useShallow((state) => state.widgets.items.flatMap((item) => describe(state, item))),
  );

  const recipes = useLibrary(
    useShallow((library) => all.map(({ settings }) => recipeName(settings?.recipe, library))),
  );

  const nameOf = (item: WidgetItem) => described[all.indexOf(item) * 2];

  const titleOf = (item: WidgetItem) => {
    const index = all.indexOf(item);

    return recipes[index] || t(described[index * 2 + 1] as TranslationKey);
  };

  return (id: string) => {
    const item = all.find((other) => other.id === id);

    if (!item) {
      return '';
    }

    const name = nameOf(item);

    if (name) {
      return name;
    }

    const title = titleOf(item);
    const index = shown.filter((other) => titleOf(other) === title).indexOf(item);

    return index > 0 ? `${title} ${index + 1}` : title;
  };
}

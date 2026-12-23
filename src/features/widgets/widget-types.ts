import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import { useT, type TranslationKey } from '@/lib/i18n';
import { settingsStore, useSetting, type Settings } from '@/lib/settings';

import { useShownWidgets } from '@/features/widgets/api/items';
import { WIDGET_CATEGORIES } from '@/features/widgets/define';
import { WIDGET_TYPES, WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import type { WidgetItem } from '@/features/widgets/settings';

const CHOICES = WIDGET_TYPES.flatMap((type) => {
  const { icon, title, category, variants = {} } = WIDGETS[type];

  return [
    { id: type as string, type, variant: null, icon, title, category },
    ...Object.entries(variants).map(([id, variant]) => ({
      id,
      type,
      variant: id,
      icon: variant.icon,
      title: variant.title,
      category: variant.category,
    })),
  ];
});

export type WidgetChoice = { id: string; type: WidgetType; variant: string | null };

export const WIDGET_CHOICES = WIDGET_CATEGORIES.map((category) => ({
  category,
  choices: CHOICES.filter((choice) => choice.category === category),
}));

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

  const nameOf = (item: WidgetItem) => described[all.indexOf(item) * 2];
  const titleOf = (item: WidgetItem) => described[all.indexOf(item) * 2 + 1] as TranslationKey;

  return (id: string) => {
    const item = all.find((other) => other.id === id);

    if (!item) {
      return '';
    }

    const name = nameOf(item);

    if (name) {
      return name;
    }

    const key = titleOf(item);
    const title = t(key);
    const index = shown.filter((other) => titleOf(other) === key).indexOf(item);

    return index > 0 ? `${title} ${index + 1}` : title;
  };
}

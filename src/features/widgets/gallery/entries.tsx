import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';

import type { WIDGET_CATEGORIES } from '@/features/widgets/define';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { WidgetPicture } from '@/features/widgets/gallery/widget-picture';
import { useWidgetActions } from '@/features/widgets/hooks';
import { useWidgetChoices } from '@/features/widgets/widget-types';

export type GalleryEntry = {
  id: string;
  name: string;
  about: string;
  category: (typeof WIDGET_CATEGORIES)[number];
  picture: ReactNode;
  add: () => string;
};

export function useBuiltInEntries(): GalleryEntry[] {
  const t = useT();
  const { add } = useWidgetActions();
  const choices = useWidgetChoices().flatMap((group) => group.choices);

  return choices.map((choice) => ({
    id: choice.id,
    name: choice.name ?? t(choice.title),
    about: choice.name ? (choice.description ?? '') : t(choice.about),
    category: choice.category,
    picture: <WidgetPicture {...choice} />,
    add: () => widgetUndo.run(() => add(choice)),
  }));
}

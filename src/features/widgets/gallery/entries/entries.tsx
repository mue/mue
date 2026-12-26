import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';

import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import { WidgetPicture } from '@/features/widgets/gallery/entries/widget-picture';
import { useWidgetActions } from '@/features/widgets/hooks';
import type { WIDGET_CATEGORIES } from '@/features/widgets/registry/define-widget';
import { useWidgetChoices } from '@/features/widgets/registry/widget-types';

export type GalleryEntry = {
  id: string;
  name: string;
  about?: string;
  category: (typeof WIDGET_CATEGORIES)[number];
  picture: ReactNode;
  keywords?: string;
  add: (added: (id: string) => void) => void;
};

export function useBuiltInEntries(): GalleryEntry[] {
  const t = useT();
  const { add } = useWidgetActions();
  const choices = useWidgetChoices().flatMap((group) => group.choices);

  return choices.map((choice) => ({
    id: choice.id,
    name: choice.name ?? t(choice.title),
    about: choice.about && t(choice.about),
    keywords: choice.description,
    category: choice.category,
    picture: <WidgetPicture {...choice} />,
    add: (added) => added(widgetUndo.run(() => add(choice))),
  }));
}

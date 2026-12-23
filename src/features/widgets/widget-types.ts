import {
  AlarmClockIcon,
  AppWindowIcon,
  CalendarDaysIcon,
  CloudIcon,
  GroupIcon,
  HandIcon,
  LinkIcon,
  MessageSquareTextIcon,
  QuoteIcon,
  SearchIcon,
  type LucideIcon,
} from 'lucide-react';

import { useT, type TranslationKey } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { useShownWidgets } from '@/features/widgets/api/items';
import type { WidgetType } from '@/features/widgets/settings';

type Definition = { icon: LucideIcon; title: TranslationKey; resizableWidth: boolean };

export const WIDGET_TYPES: Record<WidgetType, Definition> = {
  time: { icon: AlarmClockIcon, title: 'time.settings.title', resizableWidth: false },
  date: { icon: CalendarDaysIcon, title: 'date.settings.title', resizableWidth: false },
  greeting: { icon: HandIcon, title: 'greeting.settings.title', resizableWidth: true },
  message: { icon: MessageSquareTextIcon, title: 'message.settings.title', resizableWidth: true },
  quote: { icon: QuoteIcon, title: 'quote.settings.title', resizableWidth: true },
  quicklinks: { icon: LinkIcon, title: 'quicklinks.settings.title', resizableWidth: true },
  search: { icon: SearchIcon, title: 'search.settings.title', resizableWidth: true },
  weather: { icon: CloudIcon, title: 'weather.settings.title', resizableWidth: false },
  embed: { icon: AppWindowIcon, title: 'embed.settings.title', resizableWidth: true },
  group: { icon: GroupIcon, title: 'group.settings.title', resizableWidth: false },
};

export const WIDGET_TYPE_NAMES = Object.keys(WIDGET_TYPES) as WidgetType[];

export function useWidgetNames() {
  const t = useT();
  const all = useSetting('widgets.items');
  const shown = useShownWidgets();

  return (id: string) => {
    const item = all.find((other) => other.id === id);

    if (!item) {
      return '';
    }

    if (item.type === 'embed' && item.settings?.name) {
      return String(item.settings.name);
    }

    if (item.type === 'group' && item.settings?.description) {
      return String(item.settings.description);
    }

    const title = t(WIDGET_TYPES[item.type].title);
    const index = shown.filter((other) => other.type === item.type).indexOf(item);

    return index > 0 ? `${title} ${index + 1}` : title;
  };
}

import {
  AlarmClockIcon,
  AppWindowIcon,
  CalendarDaysIcon,
  CloudIcon,
  GlobeIcon,
  GroupIcon,
  HandIcon,
  LinkIcon,
  ListChecksIcon,
  HourglassIcon,
  MaximizeIcon,
  MessageSquareTextIcon,
  NewspaperIcon,
  QuoteIcon,
  RefreshCwIcon,
  SearchIcon,
  SettingsIcon,
  StickyNoteIcon,
  TimerIcon,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import { useT, type TranslationKey } from '@/lib/i18n';
import { settingsStore, useSetting, type Settings } from '@/lib/settings';

import { REFRESH_LABELS } from '@/features/refresh/labels';
import type { RefreshTarget } from '@/features/refresh/settings';
import { useShownWidgets } from '@/features/widgets/api/items';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

export const WIDGET_CATEGORIES = ['time_weather', 'text', 'search_links', 'custom'] as const;

type Definition = {
  icon: LucideIcon;
  title: TranslationKey;
  category: (typeof WIDGET_CATEGORIES)[number];
  resizableWidth: boolean;
};

export const WIDGET_TYPES: Record<WidgetType, Definition> = {
  time: {
    icon: AlarmClockIcon,
    title: 'time.settings.title',
    category: 'time_weather',
    resizableWidth: false,
  },
  date: {
    icon: CalendarDaysIcon,
    title: 'date.settings.title',
    category: 'time_weather',
    resizableWidth: false,
  },
  greeting: {
    icon: HandIcon,
    title: 'greeting.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  message: {
    icon: MessageSquareTextIcon,
    title: 'message.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  quote: {
    icon: QuoteIcon,
    title: 'quote.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  countdown: {
    icon: HourglassIcon,
    title: 'countdown.settings.title',
    category: 'time_weather',
    resizableWidth: true,
  },
  pomodoro: {
    icon: TimerIcon,
    title: 'pomodoro.settings.title',
    category: 'time_weather',
    resizableWidth: true,
  },
  news: {
    icon: NewspaperIcon,
    title: 'news.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  notes: {
    icon: StickyNoteIcon,
    title: 'notes.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  todo: {
    icon: ListChecksIcon,
    title: 'todo.settings.title',
    category: 'text',
    resizableWidth: true,
  },
  quicklinks: {
    icon: LinkIcon,
    title: 'quicklinks.settings.title',
    category: 'search_links',
    resizableWidth: true,
  },
  search: {
    icon: SearchIcon,
    title: 'search.settings.title',
    category: 'search_links',
    resizableWidth: true,
  },
  weather: {
    icon: CloudIcon,
    title: 'weather.settings.title',
    category: 'time_weather',
    resizableWidth: false,
  },
  refresh: {
    icon: RefreshCwIcon,
    title: 'refresh.settings.title',
    category: 'custom',
    resizableWidth: false,
  },
  maximise: {
    icon: MaximizeIcon,
    title: 'maximise.settings.title',
    category: 'custom',
    resizableWidth: false,
  },
  settingsButton: {
    icon: SettingsIcon,
    title: 'app.tabs.settings',
    category: 'custom',
    resizableWidth: false,
  },
  embed: {
    icon: AppWindowIcon,
    title: 'embed.settings.title',
    category: 'custom',
    resizableWidth: true,
  },
  group: {
    icon: GroupIcon,
    title: 'group.settings.title',
    category: 'custom',
    resizableWidth: false,
  },
};

export const WIDGET_TYPE_NAMES = Object.keys(WIDGET_TYPES) as WidgetType[];

export type WidgetChoice = WidgetType | 'world_clock';

const WORLD_CLOCK = {
  icon: GlobeIcon,
  title: 'time.settings.world.title',
  category: 'time_weather',
} as const;

const CHOICES = WIDGET_TYPE_NAMES.flatMap((type) => {
  const choice = { id: type as WidgetChoice, ...WIDGET_TYPES[type] };

  return type === 'time' ? [choice, { id: 'world_clock' as const, ...WORLD_CLOCK }] : [choice];
});

export const WIDGET_CHOICES = WIDGET_CATEGORIES.map((category) => ({
  category,
  choices: CHOICES.filter((choice) => choice.category === category),
}));

const namesOf = ({ notes, todo, countdown, pomodoro, news, time }: Settings) => ({
  notes: notes.name,
  todo: todo.name,
  countdown: countdown.name,
  pomodoro: pomodoro.name,
  news: news.name,
  time: time.name,
});

type Named = keyof ReturnType<typeof namesOf>;

export function useWidgetNames() {
  const t = useT();
  const all = useSetting('widgets.items');
  const shown = useShownWidgets();

  const names = useStore(settingsStore, useShallow(namesOf));
  const mainClock = useStore(settingsStore, (state) => state.time.type);
  const mainRefresh = useStore(settingsStore, (state) => state.refresh.target);

  return (id: string) => {
    const item = all.find((other) => other.id === id);

    if (!item) {
      return '';
    }

    if (item.type === 'embed' && item.settings?.name) {
      return String(item.settings.name);
    }

    if (item.type in names) {
      const name = item.settings ? item.settings.name : names[item.type as Named];

      if (name) {
        return String(name);
      }
    }

    if (item.type === 'group' && item.settings?.description) {
      return String(item.settings.description);
    }

    const titleOf = ({ type, settings }: WidgetItem): TranslationKey => {
      if (type === 'time' && (settings?.type ?? mainClock) === 'world') {
        return WORLD_CLOCK.title;
      }

      const target = type === 'refresh' && (settings?.target ?? mainRefresh);

      return target && target !== 'page'
        ? REFRESH_LABELS[target as RefreshTarget]
        : WIDGET_TYPES[type].title;
    };

    const key = titleOf(item);
    const title = t(key);
    const index = shown.filter((other) => titleOf(other) === key).indexOf(item);

    return index > 0 ? `${title} ${index + 1}` : title;
  };
}

import type { ComponentType } from 'react';

import { lazyPage } from '@/lib/lazy-page';
import { WidgetScope } from '@/lib/settings';

import type { SectionProps } from '@/features/settings/settings';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

const components = {
  greeting: lazyPage(() =>
    import('@/features/greeting/options/greeting-options').then((m) => m.GreetingOptions),
  ),
  time: lazyPage(() => import('@/features/time/options/time-options').then((m) => m.TimeOptions)),
  date: lazyPage(() => import('@/features/time/options/date-options').then((m) => m.DateOptions)),
  quicklinks: lazyPage(() =>
    import('@/features/quicklinks/options/quicklinks-options').then((m) => m.QuickLinksOptions),
  ),
  quote: lazyPage(() =>
    import('@/features/quote/options/quote-options').then((m) => m.QuoteOptions),
  ),
  message: lazyPage(() =>
    import('@/features/message/options/message-options').then((m) => m.MessageOptions),
  ),
  search: lazyPage(() =>
    import('@/features/search/options/search-options').then((m) => m.SearchOptions),
  ),
  weather: lazyPage(() =>
    import('@/features/weather/options/weather-options').then((m) => m.WeatherOptions),
  ),
  countdown: lazyPage(() =>
    import('@/features/countdown/options/countdown-options').then((m) => m.CountdownOptions),
  ),
  pomodoro: lazyPage(() =>
    import('@/features/pomodoro/options/pomodoro-options').then((m) => m.PomodoroOptions),
  ),
  news: lazyPage(() => import('@/features/news/options/news-options').then((m) => m.NewsOptions)),
  notes: lazyPage(() =>
    import('@/features/notes/options/notes-options').then((m) => m.NotesOptions),
  ),
  todo: lazyPage(() => import('@/features/todo/options/todo-options').then((m) => m.TodoOptions)),
  refresh: lazyPage(() =>
    import('@/features/refresh/options/refresh-options').then((m) => m.RefreshOptions),
  ),
  maximise: lazyPage(() =>
    import('@/features/maximise/options/maximise-options').then((m) => m.MaximiseOptions),
  ),
  settingsButton: lazyPage(() =>
    import('@/features/settings-button/options/settings-button-options').then(
      (m) => m.SettingsButtonOptions,
    ),
  ),
  group: lazyPage(() =>
    import('@/features/widgets/options/group-options').then((m) => m.GroupOptions),
  ),
  embed: lazyPage(() =>
    import('@/features/widgets/options/embed-options').then((m) => m.EmbedOptions),
  ),
} satisfies Record<WidgetType, ComponentType<SectionProps>>;

export const widgetPages = Object.values(components);

type Props = {
  item: WidgetItem;
  subSection: string | null;
  onSubSectionChange: (subSection: string | null) => void;
};

export function WidgetOptions({ item, subSection, onSubSectionChange }: Props) {
  const Options: ComponentType<SectionProps> = components[item.type];

  return (
    <WidgetScope value={item.id}>
      <Options
        key={item.id}
        currentSubSection={subSection}
        onSubSectionChange={onSubSectionChange}
        sectionName={item.type}
      />
    </WidgetScope>
  );
}

import { lazy, type ComponentType, type ReactNode } from 'react';

import { lazyPage, type LazyPage } from '@/lib/lazy-page';

import { Countdown } from '@/features/countdown/countdown';
import { Greeting } from '@/features/greeting/greeting';
import { Maximise } from '@/features/maximise/maximise';
import { Message } from '@/features/message/message';
import { Notes } from '@/features/notes/notes';
import { NotesMenu } from '@/features/notes/notes-menu';
import { Pomodoro } from '@/features/pomodoro/pomodoro';
import { QuickLinks } from '@/features/quicklinks/quicklinks';
import { QuoteMenu } from '@/features/quote/components/quote-menu';
import { Quote } from '@/features/quote/quote';
import { Refresh } from '@/features/refresh/refresh';
import { RefreshMenu } from '@/features/refresh/refresh-menu';
import { Search } from '@/features/search/search';
import { SearchMenu } from '@/features/search/search-menu';
import { SettingsButton } from '@/features/settings-button/settings-button';
import type { SectionProps } from '@/features/settings/settings';
import { Clock } from '@/features/time/clock';
import { DateWidget } from '@/features/time/date';
import { TodoMenu } from '@/features/todo/todo-menu';
import { CardMenu } from '@/features/widgets/components/card-menu';
import { Embed } from '@/features/widgets/components/embed';
import type { WidgetType } from '@/features/widgets/definitions';
import '@/features/news/state';

const Weather = lazy(() => import('@/features/weather/weather'));
const News = lazy(() => import('@/features/news/news'));
const Todo = lazy(() =>
  import('@/features/todo/todo').then((module) => ({ default: module.Todo })),
);

type View = {
  component: ComponentType | null;
  menu?: ReactNode;
  options: LazyPage<SectionProps>;
};

export const VIEWS: Record<WidgetType, View> = {
  time: {
    component: Clock,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/time/options/time-options').then((m) => m.TimeOptions),
    ),
  },
  date: {
    component: DateWidget,
    options: lazyPage(() =>
      import('@/features/time/options/date-options').then((m) => m.DateOptions),
    ),
  },
  greeting: {
    component: Greeting,
    options: lazyPage(() =>
      import('@/features/greeting/options/greeting-options').then((m) => m.GreetingOptions),
    ),
  },
  message: {
    component: Message,
    options: lazyPage(() =>
      import('@/features/message/options/message-options').then((m) => m.MessageOptions),
    ),
  },
  quote: {
    component: Quote,
    menu: <QuoteMenu />,
    options: lazyPage(() =>
      import('@/features/quote/options/quote-options').then((m) => m.QuoteOptions),
    ),
  },
  countdown: {
    component: Countdown,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/countdown/options/countdown-options').then((m) => m.CountdownOptions),
    ),
  },
  pomodoro: {
    component: Pomodoro,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/pomodoro/options/pomodoro-options').then((m) => m.PomodoroOptions),
    ),
  },
  news: {
    component: News,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/news/options/news-options').then((m) => m.NewsOptions),
    ),
  },
  notes: {
    component: Notes,
    menu: <NotesMenu />,
    options: lazyPage(() =>
      import('@/features/notes/options/notes-options').then((m) => m.NotesOptions),
    ),
  },
  todo: {
    component: Todo,
    menu: <TodoMenu />,
    options: lazyPage(() =>
      import('@/features/todo/options/todo-options').then((m) => m.TodoOptions),
    ),
  },
  quicklinks: {
    component: QuickLinks,
    options: lazyPage(() =>
      import('@/features/quicklinks/options/quicklinks-options').then((m) => m.QuickLinksOptions),
    ),
  },
  search: {
    component: Search,
    menu: <SearchMenu />,
    options: lazyPage(() =>
      import('@/features/search/options/search-options').then((m) => m.SearchOptions),
    ),
  },
  weather: {
    component: Weather,
    options: lazyPage(() =>
      import('@/features/weather/options/weather-options').then((m) => m.WeatherOptions),
    ),
  },
  refresh: {
    component: Refresh,
    menu: <RefreshMenu />,
    options: lazyPage(() =>
      import('@/features/refresh/options/refresh-options').then((m) => m.RefreshOptions),
    ),
  },
  maximise: {
    component: Maximise,
    options: lazyPage(() =>
      import('@/features/maximise/options/maximise-options').then((m) => m.MaximiseOptions),
    ),
  },
  settingsButton: {
    component: SettingsButton,
    options: lazyPage(() =>
      import('@/features/settings-button/options/settings-button-options').then(
        (m) => m.SettingsButtonOptions,
      ),
    ),
  },
  embed: {
    component: Embed,
    options: lazyPage(() =>
      import('@/features/widgets/options/embed-options').then((m) => m.EmbedOptions),
    ),
  },
  group: {
    component: null,
    options: lazyPage(() =>
      import('@/features/widgets/options/group-options').then((m) => m.GroupOptions),
    ),
  },
};

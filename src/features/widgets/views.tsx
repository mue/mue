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
import { QuoteInfo } from '@/features/quote/quote-info';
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
import '@/features/custom/state';
import '@/features/news/state';

const Custom = lazy(() => import('@/features/custom/custom'));
const Weather = lazy(() => import('@/features/weather/weather'));
const News = lazy(() => import('@/features/news/news'));
const Todo = lazy(() =>
  import('@/features/todo/todo').then((module) => ({ default: module.Todo })),
);

type View = {
  component: ComponentType<{ preview?: boolean }> | null;
  menu?: ReactNode;
  options: LazyPage<SectionProps>;
  quick: LazyPage<SectionProps>;
};

export const VIEWS: Record<WidgetType, View> = {
  time: {
    component: Clock,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/time/options/time-options').then((m) => m.TimeOptions),
    ),
    quick: lazyPage(() => import('@/features/time/options/time-options').then((m) => m.TimeQuick)),
  },
  date: {
    component: DateWidget,
    options: lazyPage(() =>
      import('@/features/time/options/date-options').then((m) => m.DateOptions),
    ),
    quick: lazyPage(() => import('@/features/time/options/date-options').then((m) => m.DateQuick)),
  },
  greeting: {
    component: Greeting,
    options: lazyPage(() =>
      import('@/features/greeting/options/greeting-options').then((m) => m.GreetingOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/greeting/options/greeting-options').then((m) => m.GreetingQuick),
    ),
  },
  message: {
    component: Message,
    options: lazyPage(() =>
      import('@/features/message/options/message-options').then((m) => m.MessageOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/message/options/message-options').then((m) => m.MessageQuick),
    ),
  },
  quote: {
    component: Quote,
    menu: <QuoteMenu />,
    options: lazyPage(() =>
      import('@/features/quote/options/quote-options').then((m) => m.QuoteOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/quote/options/quote-options').then((m) => m.QuoteQuick),
    ),
  },
  quoteInfo: {
    component: QuoteInfo,
    menu: <QuoteMenu />,
    options: lazyPage(() =>
      import('@/features/quote/options/quote-info-options').then((m) => m.QuoteInfoOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/quote/options/quote-info-options').then((m) => m.QuoteInfoQuick),
    ),
  },
  countdown: {
    component: Countdown,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/countdown/options/countdown-options').then((m) => m.CountdownOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/countdown/options/countdown-options').then((m) => m.CountdownQuick),
    ),
  },
  pomodoro: {
    component: Pomodoro,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/pomodoro/options/pomodoro-options').then((m) => m.PomodoroOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/pomodoro/options/pomodoro-options').then((m) => m.PomodoroQuick),
    ),
  },
  news: {
    component: News,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/news/options/news-options').then((m) => m.NewsOptions),
    ),
    quick: lazyPage(() => import('@/features/news/options/news-options').then((m) => m.NewsQuick)),
  },
  notes: {
    component: Notes,
    menu: <NotesMenu />,
    options: lazyPage(() =>
      import('@/features/notes/options/notes-options').then((m) => m.NotesOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/notes/options/notes-options').then((m) => m.NotesQuick),
    ),
  },
  todo: {
    component: Todo,
    menu: <TodoMenu />,
    options: lazyPage(() =>
      import('@/features/todo/options/todo-options').then((m) => m.TodoOptions),
    ),
    quick: lazyPage(() => import('@/features/todo/options/todo-options').then((m) => m.TodoQuick)),
  },
  quicklinks: {
    component: QuickLinks,
    options: lazyPage(() =>
      import('@/features/quicklinks/options/quicklinks-options').then((m) => m.QuickLinksOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/quicklinks/options/quicklinks-options').then((m) => m.QuickLinksQuick),
    ),
  },
  search: {
    component: Search,
    menu: <SearchMenu />,
    options: lazyPage(() =>
      import('@/features/search/options/search-options').then((m) => m.SearchOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/search/options/search-options').then((m) => m.SearchQuick),
    ),
  },
  weather: {
    component: Weather,
    options: lazyPage(() =>
      import('@/features/weather/options/weather-options').then((m) => m.WeatherOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/weather/options/weather-options').then((m) => m.WeatherQuick),
    ),
  },
  refresh: {
    component: Refresh,
    menu: <RefreshMenu />,
    options: lazyPage(() =>
      import('@/features/refresh/options/refresh-options').then((m) => m.RefreshOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/refresh/options/refresh-options').then((m) => m.RefreshQuick),
    ),
  },
  maximise: {
    component: Maximise,
    options: lazyPage(() =>
      import('@/features/maximise/options/maximise-options').then((m) => m.MaximiseOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/maximise/options/maximise-options').then((m) => m.MaximiseQuick),
    ),
  },
  settingsButton: {
    component: SettingsButton,
    options: lazyPage(() =>
      import('@/features/settings-button/options/settings-button-options').then(
        (m) => m.SettingsButtonOptions,
      ),
    ),
    quick: lazyPage(() =>
      import('@/features/settings-button/options/settings-button-options').then(
        (m) => m.SettingsButtonQuick,
      ),
    ),
  },
  custom: {
    component: Custom,
    menu: <CardMenu />,
    options: lazyPage(() =>
      import('@/features/custom/options/custom-options').then((m) => m.CustomOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/custom/options/custom-options').then((m) => m.CustomQuick),
    ),
  },
  embed: {
    component: Embed,
    options: lazyPage(() =>
      import('@/features/widgets/options/embed-options').then((m) => m.EmbedOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/widgets/options/embed-options').then((m) => m.EmbedQuick),
    ),
  },
  group: {
    component: null,
    options: lazyPage(() =>
      import('@/features/widgets/options/group-options').then((m) => m.GroupOptions),
    ),
    quick: lazyPage(() =>
      import('@/features/widgets/options/group-options').then((m) => m.GroupQuick),
    ),
  },
};

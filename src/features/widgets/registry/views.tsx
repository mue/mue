import { type ComponentType, type ReactNode } from 'react';

import { lazyPage, type LazyPage } from '@/lib/loading/lazy-page';

import { Countdown } from '@/features/countdown/countdown';
import { Greeting } from '@/features/greeting/greeting';
import { Maximise } from '@/features/maximise/maximise';
import { Message } from '@/features/message/message';
import { Notes } from '@/features/notes/notes';
import { NotesMenu } from '@/features/notes/notes-menu';
import { PhotoArrows } from '@/features/photo-arrows/photo-arrows';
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
import { CardMenu } from '@/features/widgets/components/menus/card-menu';
import { Embed } from '@/features/widgets/embed/embed';
import type { WidgetType } from '@/features/widgets/registry/registry';
import '@/features/custom/state';
import '@/features/news/state';

type Preview = { preview?: boolean };

const Custom = lazyPage<Preview>(() =>
  import('@/features/custom/custom').then((module) => module.default),
);
const Weather = lazyPage<Preview>(() =>
  import('@/features/weather/weather').then((module) => module.default),
);
const News = lazyPage<Preview>(() =>
  import('@/features/news/news').then((module) => module.default),
);
const Todo = lazyPage<Preview>(() => import('@/features/todo/todo').then((module) => module.Todo));

type View = {
  component: ComponentType<Preview> | LazyPage<Preview> | null;
  menu?: ReactNode;
  options: LazyPage<SectionProps>;
  quick: LazyPage<SectionProps>;
};

function pages<Name extends string>(
  load: () => Promise<Record<Name, ComponentType<SectionProps>>>,
  options: Name,
  quick: Name,
) {
  return {
    options: lazyPage(() => load().then((module) => module[options])),
    quick: lazyPage(() => load().then((module) => module[quick])),
  };
}

export const VIEWS: Record<WidgetType, View> = {
  time: {
    component: Clock,
    menu: <CardMenu />,
    ...pages(() => import('@/features/time/options/time-options'), 'TimeOptions', 'TimeQuick'),
  },
  date: {
    component: DateWidget,
    ...pages(() => import('@/features/time/options/date-options'), 'DateOptions', 'DateQuick'),
  },
  greeting: {
    component: Greeting,
    ...pages(
      () => import('@/features/greeting/options/greeting-options'),
      'GreetingOptions',
      'GreetingQuick',
    ),
  },
  message: {
    component: Message,
    ...pages(
      () => import('@/features/message/options/message-options'),
      'MessageOptions',
      'Messages',
    ),
  },
  quote: {
    component: Quote,
    menu: <QuoteMenu />,
    ...pages(() => import('@/features/quote/options/quote-options'), 'QuoteOptions', 'QuoteQuick'),
  },
  quoteInfo: {
    component: QuoteInfo,
    menu: <QuoteMenu />,
    ...pages(
      () => import('@/features/quote/options/quote-info-options'),
      'QuoteInfoOptions',
      'QuoteInfoQuick',
    ),
  },
  countdown: {
    component: Countdown,
    menu: <CardMenu />,
    ...pages(
      () => import('@/features/countdown/options/countdown-options'),
      'CountdownOptions',
      'CountdownQuick',
    ),
  },
  pomodoro: {
    component: Pomodoro,
    menu: <CardMenu />,
    ...pages(
      () => import('@/features/pomodoro/options/pomodoro-options'),
      'PomodoroOptions',
      'PomodoroQuick',
    ),
  },
  news: {
    component: News,
    menu: <CardMenu />,
    ...pages(() => import('@/features/news/options/news-options'), 'NewsOptions', 'NewsQuick'),
  },
  notes: {
    component: Notes,
    menu: <NotesMenu />,
    ...pages(() => import('@/features/notes/options/notes-options'), 'NotesOptions', 'NotesQuick'),
  },
  todo: {
    component: Todo,
    menu: <TodoMenu />,
    ...pages(() => import('@/features/todo/options/todo-options'), 'TodoOptions', 'TodoQuick'),
  },
  quicklinks: {
    component: QuickLinks,
    ...pages(
      () => import('@/features/quicklinks/options/quicklinks-options'),
      'QuickLinksOptions',
      'QuickLinksQuick',
    ),
  },
  search: {
    component: Search,
    menu: <SearchMenu />,
    ...pages(
      () => import('@/features/search/options/search-options'),
      'SearchOptions',
      'SearchQuick',
    ),
  },
  weather: {
    component: Weather,
    ...pages(
      () => import('@/features/weather/options/weather-options'),
      'WeatherOptions',
      'WeatherQuick',
    ),
  },
  refresh: {
    component: Refresh,
    menu: <RefreshMenu />,
    ...pages(
      () => import('@/features/refresh/options/refresh-options'),
      'RefreshOptions',
      'RefreshQuick',
    ),
  },
  maximise: {
    component: Maximise,
    ...pages(
      () => import('@/features/maximise/options/maximise-options'),
      'MaximiseOptions',
      'MaximiseQuick',
    ),
  },
  photoArrows: {
    component: PhotoArrows,
    ...pages(
      () => import('@/features/photo-arrows/options/photo-arrows-options'),
      'PhotoArrowsOptions',
      'PhotoArrowsQuick',
    ),
  },
  settingsButton: {
    component: SettingsButton,
    ...pages(
      () => import('@/features/settings-button/options/settings-button-options'),
      'SettingsButtonOptions',
      'SettingsButtonQuick',
    ),
  },
  custom: {
    component: Custom,
    menu: <CardMenu />,
    ...pages(
      () => import('@/features/custom/options/custom-options'),
      'CustomOptions',
      'CustomQuick',
    ),
  },
  embed: {
    component: Embed,
    ...pages(() => import('@/features/widgets/embed/embed-options'), 'EmbedOptions', 'EmbedQuick'),
  },
  group: {
    component: null,
    ...pages(() => import('@/features/widgets/group/group-options'), 'GroupOptions', 'GroupQuick'),
  },
};

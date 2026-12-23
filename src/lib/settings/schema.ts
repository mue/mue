import { backgroundSettings } from '@/features/background/settings';
import { countdownSettings } from '@/features/countdown/settings';
import { greetingSettings } from '@/features/greeting/settings';
import { keybindSettings } from '@/features/keybinds/settings';
import { maximiseSettings } from '@/features/maximise/settings';
import { messageSettings } from '@/features/message/settings';
import { newsSettings } from '@/features/news/settings';
import { notesSettings } from '@/features/notes/settings';
import { pomodoroSettings } from '@/features/pomodoro/settings';
import { quicklinksSettings } from '@/features/quicklinks/settings';
import { quoteSettings } from '@/features/quote/settings';
import { refreshSettings } from '@/features/refresh/settings';
import { searchSettings } from '@/features/search/settings';
import { settingsButtonSettings } from '@/features/settings-button/settings';
import { appSettings, experimentalSettings } from '@/features/settings/app-settings';
import { statsSettings } from '@/features/stats/settings';
import { dateSettings, timeSettings } from '@/features/time/settings';
import { todoSettings } from '@/features/todo/settings';
import { weatherSettings } from '@/features/weather/settings';
import { embedSettings, groupSettings, widgetSettings } from '@/features/widgets/settings';

export const schema = {
  app: appSettings,
  experimental: experimentalSettings,
  background: backgroundSettings,
  countdown: countdownSettings,
  date: dateSettings,
  embed: embedSettings,
  greeting: greetingSettings,
  group: groupSettings,
  keybinds: keybindSettings,
  message: messageSettings,
  maximise: maximiseSettings,
  news: newsSettings,
  notes: notesSettings,
  pomodoro: pomodoroSettings,
  quicklinks: quicklinksSettings,
  quote: quoteSettings,
  refresh: refreshSettings,
  search: searchSettings,
  settingsButton: settingsButtonSettings,
  stats: statsSettings,
  time: timeSettings,
  todo: todoSettings,
  weather: weatherSettings,
  widgets: widgetSettings,
};

export type Settings = typeof schema;
export type Section = keyof Settings;

type Leaf = string | number | boolean | null | readonly unknown[];

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Leaf
    ? `${Prefix}${K}`
    : `${Prefix}${K}` | Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type SettingPath = Paths<Settings>;

export type PathValue<P extends string, T = Settings> = P extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T
    ? PathValue<Rest, T[Head]>
    : never
  : P extends keyof T
    ? T[P]
    : never;

export type PathOf<V> = {
  [P in SettingPath]: PathValue<P> extends V ? P : never;
}[SettingPath];

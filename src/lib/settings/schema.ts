import { backgroundSettings } from '@/features/background/settings';
import { countdownSettings } from '@/features/countdown/settings';
import { greetingSettings } from '@/features/greeting/settings';
import { keybindSettings } from '@/features/keybinds/settings';
import { maximiseSettings } from '@/features/maximise/settings';
import { messageSettings } from '@/features/message/settings';
import { newsSettings } from '@/features/news/settings';
import { notesSettings } from '@/features/notes/settings';
import { quicklinksSettings } from '@/features/quicklinks/settings';
import { quoteSettings } from '@/features/quote/settings';
import { refreshSettings } from '@/features/refresh/settings';
import { searchSettings } from '@/features/search/settings';
import { settingsButtonSettings } from '@/features/settings-button/settings';
import { appSettings } from '@/features/settings/app-settings';
import { statsSettings } from '@/features/stats/settings';
import { widgetSections } from '@/features/widgets/definitions';
import { widgetSettings } from '@/features/widgets/settings';

export const schema = {
  app: appSettings,
  background: backgroundSettings,
  keybinds: keybindSettings,
  stats: statsSettings,
  widgets: widgetSettings,
  ...widgetSections,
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

import { backgroundSettings } from '@/features/background/settings';
import { keybindSettings } from '@/features/keybinds/settings';
import { appSettings, experimentalSettings } from '@/features/settings/app-settings';
import { statsSettings } from '@/features/stats/settings';
import { widgetSections } from '@/features/widgets/definitions';
import { widgetSettings } from '@/features/widgets/settings';

export const schema = {
  app: appSettings,
  experimental: experimentalSettings,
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

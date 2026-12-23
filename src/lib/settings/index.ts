import { useStore } from 'zustand';

import {
  schema,
  type PathValue,
  type Section,
  type SettingPath,
  type Settings,
} from '@/lib/settings/schema';
import { createPersistedStore } from '@/lib/storage/persisted';

export { schema };
export type { PathOf, PathValue, Section, SettingPath, Settings } from '@/lib/settings/schema';

export const settingsStore = createPersistedStore('settings', schema, { split: true });

export const read = (state: object, path: string): unknown => {
  return path
    .split('.')
    .reduce<unknown>((value, key) => (value as Record<string, unknown>)?.[key], state);
};

function write(state: Record<string, unknown>, [key, ...rest]: string[], value: unknown): object {
  return {
    ...state,
    [key!]: rest.length ? write(state[key!] as Record<string, unknown>, rest, value) : value,
  };
}

export const getSetting = <P extends SettingPath>(path: P) => {
  return read(settingsStore.getState(), path) as PathValue<P>;
};

export const useSetting = <P extends SettingPath>(path: P) => {
  return useStore(settingsStore, (state) => read(state, path)) as PathValue<P>;
};

export function setSetting<P extends SettingPath>(path: P, value: PathValue<P>) {
  if (Object.is(getSetting(path), value)) {
    return;
  }

  settingsStore.setState((state) => write(state, path.split('.'), value) as Settings, true);
}

export const updateSetting = <P extends SettingPath>(
  path: P,
  update: (value: PathValue<P>) => PathValue<P>,
) => {
  return setSetting(path, update(getSetting(path)));
};

export const resetSetting = (path: SettingPath) => setSetting(path, read(schema, path) as never);

export const resetSection = (section: Section) => {
  return settingsStore.setState((state) => ({ ...state, [section]: schema[section] }), true);
};

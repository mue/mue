import { createContext, useContext, useMemo } from 'react';
import { useStore } from 'zustand';

import {
  type PathOf,
  type PathValue,
  schema,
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

const WidgetScopeContext = createContext<string | null>(null);

export const WidgetScope = WidgetScopeContext.Provider;
export const useWidgetScope = () => useContext(WidgetScopeContext);

type Sample = { type: string; settings: Record<string, unknown>; size?: number };

const SampleContext = createContext<Sample | null>(null);

export const SampleSettings = SampleContext.Provider;

const copyFor = (state: Settings, path: string, scope: string | null) => {
  return scope === null
    ? undefined
    : state.widgets.items.find(
        ({ id, type, settings }) => id === scope && settings && path.startsWith(`${type}.`),
      );
};

const readCopy = ({ type, settings }: Sample, path: string) => {
  return read({ [type]: settings }, path) ?? read(schema, path);
};

export function readScoped(state: Settings, path: string, scope: string | null) {
  const copy = copyFor(state, path, scope);

  if (!copy) {
    return read(state, path);
  }

  return readCopy(copy as Sample, path);
}

export const getSetting = <P extends SettingPath>(path: P, scope: string | null = null) => {
  return readScoped(settingsStore.getState(), path, scope) as PathValue<P>;
};

export const useSetting = <P extends SettingPath>(path: P) => {
  const scope = useWidgetScope();
  const sample = useContext(SampleContext);

  return useStore(settingsStore, (state) => {
    return sample && path.startsWith(`${sample.type}.`)
      ? readCopy(sample, path)
      : readScoped(state, path, scope);
  }) as PathValue<P>;
};

export const useIsSample = () => useContext(SampleContext) !== null;

export const useWidgetSize = () => {
  const sample = useContext(SampleContext);
  const size = useSetting('app.widgetSize');

  return sample ? (sample.size ?? 100) : size;
};

export const useZoom = (path: PathOf<number>) => {
  const zoom = useSetting(path);

  return (zoom * useWidgetSize()) / 100;
};

export function setSetting<P extends SettingPath>(
  path: P,
  value: PathValue<P>,
  scope: string | null = null,
) {
  if (Object.is(getSetting(path, scope), value)) {
    return;
  }

  settingsStore.setState((state) => {
    const copy = copyFor(state, path, scope);

    if (!copy) {
      return write(state, path.split('.'), value) as Settings;
    }

    const settings = write(copy.settings!, path.split('.').slice(1), value);
    const items = state.widgets.items.map((item) =>
      item === copy ? ({ ...item, settings } as typeof item) : item,
    );

    return { ...state, widgets: { ...state.widgets, items } };
  }, true);
}

export const updateSetting = <P extends SettingPath>(
  path: P,
  update: (value: PathValue<P>) => PathValue<P>,
) => {
  return setSetting(path, update(getSetting(path)));
};

export const resetSetting = (path: SettingPath, scope: string | null = null) => {
  return setSetting(path, read(schema, path) as never, scope);
};

export function useSettingActions() {
  const scope = useWidgetScope();

  return useMemo(
    () => ({
      setSetting: <P extends SettingPath>(path: P, value: PathValue<P>) =>
        setSetting(path, value, scope),
      resetSetting: (path: SettingPath) => resetSetting(path, scope),
    }),
    [scope],
  );
}

export function useSettingsChanged(paths: SettingPath[]) {
  const scope = useWidgetScope();

  return useStore(settingsStore, (state) =>
    paths.some(
      (path) =>
        JSON.stringify(readScoped(state, path, scope)) !== JSON.stringify(read(schema, path)),
    ),
  );
}

export const resetSection = (section: Section) => {
  return settingsStore.setState((state) => ({ ...state, [section]: schema[section] }), true);
};

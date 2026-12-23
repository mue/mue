import { useState } from 'react';
import { useStore } from 'zustand';

import { getSetting, read, schema, setSetting, settingsStore, type PathOf } from '@/lib/settings';
import { showReminder } from '@/lib/ui';

export type ControlProps<T> = {
  name: PathOf<T>;
  element?: string;
  onChange?: (value: T) => void;
  disabled?: boolean;
};

export const useControlValue = <T>(name?: PathOf<T>) => {
  return useStore(settingsStore, (state) => (name ? read(state, name) : undefined)) as T;
};

export const readControl = <T>(name: PathOf<T>) => getSetting(name) as T;

export function useControl<T>(name: PathOf<T> | undefined, value: T) {
  const stored = useControlValue<T>(name);

  const [local, setLocal] = useState(value);

  const write = (next: T) => (name ? writeControl(name, next) : setLocal(next));

  return [name ? stored : local, write] as const;
}

export const defaultOf = <T>(name: PathOf<T>) => read(schema, name) as T;

export const writeControl = <T>(name: PathOf<T>, value: T) => setSetting(name, value as never);

export function announce(element?: string) {
  if (element && !document.querySelector(element)) {
    showReminder();
  }
}

export const fieldLabel = 'text-[0.75rem] font-medium tracking-[0.5px] text-glass-muted uppercase';

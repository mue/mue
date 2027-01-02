import { useStore } from 'zustand';

import {
  type PathValue,
  readScoped,
  type SettingPath,
  settingsStore,
  useWidgetScope,
} from '@/lib/settings';

import { quoteFor } from '@/features/quote/api/links';

export function useFollowedQuote() {
  const scope = useWidgetScope();

  return useStore(settingsStore, (state) => quoteFor(state, scope));
}

export function useSettingOf<P extends SettingPath>(path: P, id: string | null) {
  return useStore(settingsStore, (state) => readScoped(state, path, id)) as PathValue<P>;
}

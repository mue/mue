import { useStore } from 'zustand';

import {
  readScoped,
  settingsStore,
  useWidgetScope,
  type PathValue,
  type SettingPath,
} from '@/lib/settings';

import { quoteFor } from '@/features/quote/api/links';

export function useFollowedQuote() {
  const scope = useWidgetScope();

  return useStore(settingsStore, (state) => quoteFor(state, scope));
}

export function useSettingOf<P extends SettingPath>(path: P, id: string | null) {
  return useStore(settingsStore, (state) => readScoped(state, path, id)) as PathValue<P>;
}

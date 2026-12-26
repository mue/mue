import { settingsStore } from '@/lib/settings';

import { isShown } from '@/features/widgets/api/items/read';
import { VIEWS } from '@/features/widgets/registry/views';

const LONGEST_WAIT = 300;

export function preloadWidgets() {
  const state = settingsStore.getState();
  const shown = state.widgets.items.filter((item) => isShown(state, item));

  const loading = [...new Set(shown.map(({ type }) => type))].map((type) => {
    const { component } = VIEWS[type];

    return component && 'preload' in component ? component.preload() : undefined;
  });

  const waited = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));

  return Promise.race([Promise.allSettled(loading), waited]);
}

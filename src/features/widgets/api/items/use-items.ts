import { useMemo } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import { readScoped, settingsStore, type Settings } from '@/lib/settings';

import { buttonSize, type PinnedButton } from '@/features/widgets/api/geometry/buttons';
import { isShown, isShownAsButton, isPinnedButton } from '@/features/widgets/api/items/read';
import { type WidgetItem } from '@/features/widgets/settings';

export function useShownWidgets() {
  return useStore(
    settingsStore,
    useShallow((state) => state.widgets.items.filter((item) => isShown(state, item))),
  );
}

const pinnedButtons = (state: Settings): PinnedButton[] => {
  return state.widgets.items
    .filter((item) => isShown(state, item) && isPinnedButton(state, item))
    .filter(({ type }) => type !== 'maximise' || state.background.enabled)
    .map(({ id, type, position }) => ({
      position: position!,
      size: buttonSize(readScoped(state, `${type}.zoom`, id) as number),
    }));
};

export function usePinnedButtons() {
  const buttons = useStore(settingsStore, (state) => JSON.stringify(pinnedButtons(state)));

  return useMemo(() => JSON.parse(buttons) as PinnedButton[], [buttons]);
}

export const useShownAsButton = (item: WidgetItem | undefined) => {
  return useStore(settingsStore, (state) => item !== undefined && isShownAsButton(state, item));
};

import type { CSSProperties } from 'react';
import { useStore } from 'zustand';

import { readScoped, settingsStore, useWidgetScope } from '@/lib/settings';

import type { Surface } from '@/features/settings/surface';
import { boxPadding, pageVars, widgetVars } from '@/features/widgets/appearance';
import { WIDGETS } from '@/features/widgets/registry/registry';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

type Look = { style: CSSProperties; boxed: boolean };

export function useWidgetLook({
  id,
  type,
  settings,
}: Pick<WidgetItem, 'id' | 'type' | 'settings'>): Look {
  const section = useStore(settingsStore, (state) => state[type] as Record<string, unknown>);

  const surface = useStore(settingsStore, (state) => {
    return readScoped(state, `${type}.surface`, id) as (Surface & { custom: boolean }) | undefined;
  });

  const colour = useStore(settingsStore, (state) => {
    return type === 'group' ? undefined : (readScoped(state, `${type}.colour`, id) as string);
  });

  const { boxed = false } = WIDGETS[type];
  const inBox = typeof boxed === 'function' ? boxed({ ...section, ...settings }) : boxed;
  const box = inBox && surface?.custom && surface.background !== 'none';

  return {
    boxed: Boolean(box),
    style: { ...widgetVars({ colour, surface }), ...(box && { padding: boxPadding(surface) }) },
  };
}

export const usePageLook = () => {
  const surface = useStore(settingsStore, (state) => state.app.surface);
  const colour = useStore(settingsStore, (state) => state.app.widgetColour);

  return pageVars(surface, colour);
};

export function useScopedLook(type: WidgetType) {
  const id = useWidgetScope() ?? type;
  const item = useStore(settingsStore, (state) => {
    return state.widgets.items.find((widget) => widget.id === id);
  });

  return useWidgetLook(item ?? { id, type, settings: null });
}

import { isPrimary, WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

export const createId = (type: WidgetType) => `${type}-${Math.random().toString(36).slice(2, 10)}`;

export function createCopy(type: WidgetType, settings: object): WidgetItem {
  return {
    id: createId(type),
    type,
    position: null,
    width: WIDGETS[type].size?.width ?? null,
    height: WIDGETS[type].size?.height ?? null,
    settings: structuredClone(
      isPrimary(type) ? { ...settings, enabled: true } : settings,
    ) as Record<string, unknown>,
  };
}

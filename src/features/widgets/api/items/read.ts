import { getSetting, readScoped, settingsStore, type Settings } from '@/lib/settings';

import {
  isButton,
  isPrimary,
  isZoomable,
  type WidgetType,
} from '@/features/widgets/registry/registry';
import { type Column, type WidgetItem } from '@/features/widgets/settings';

export const COLUMNS: Column[] = ['left', 'center', 'right'];

export const columnOf = (item: WidgetItem) => item.column ?? 'center';

export const isSide = (column: string): column is Column => {
  return (COLUMNS as string[]).includes(column);
};

export const anchorOf = (item: WidgetItem) => {
  const column = columnOf(item);

  return item.position?.anchor ?? (isSide(column) ? column : 'center');
};

export const inColumn = (items: WidgetItem[], column: string) => {
  return items.filter((item) => item.position === null && columnOf(item) === column);
};

export const items = () => getSetting('widgets.items');

export const isShown = (state: Settings, { type, settings, hidden }: WidgetItem) => {
  return settings !== null ? !hidden : isPrimary(type) && state[type].enabled;
};

const HIDES_BEHIND_BUTTON = new Set<WidgetType>(['notes', 'todo', 'quicklinks']);

export const isShownAsButton = (state: Settings, { id, type }: WidgetItem) => {
  return HIDES_BEHIND_BUTTON.has(type) && readScoped(state, `${type}.show`, id) === 'button';
};

export const isPinnedButton = (state: Settings, item: WidgetItem) => {
  return item.position !== null && (isButton(item.type) || isShownAsButton(state, item));
};

export const findWidget = (id: string | null | undefined) => {
  return items().find((item) => item.id === id);
};

export const widgetZoom = (id: string, type: WidgetType) => {
  return isZoomable(type)
    ? (readScoped(settingsStore.getState(), `${type}.zoom`, id) as number)
    : 100;
};

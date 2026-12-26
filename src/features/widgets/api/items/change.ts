import { getSetting, setSetting, settingsStore } from '@/lib/settings';

import { inColumn, items, isShown, findWidget } from '@/features/widgets/api/items/read';
import {
  isZoomable,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/registry/registry';
import { isControl, type Position, type WidgetItem } from '@/features/widgets/settings';

export const save = (next: WidgetItem[]) => setSetting('widgets.items', next);

export const setEnabled = (type: PrimaryType, enabled: boolean) => {
  return setSetting(`${type}.enabled`, enabled);
};

export function updateWidget(
  id: string,
  changes: Partial<Pick<WidgetItem, 'position' | 'width' | 'height'>>,
) {
  return save(items().map((item) => (item.id === id ? { ...item, ...changes } : item)));
}

export function placeAll(positions: Record<string, Position>) {
  const ids = Object.keys(positions);

  if (ids.some((id) => !isControl(id))) {
    save(
      items().map((item) => {
        const position = positions[item.id];

        return position ? { ...item, position } : item;
      }),
    );
  }

  const controls = Object.fromEntries(Object.entries(positions).filter(([id]) => isControl(id)));

  if (Object.keys(controls).length) {
    setSetting('widgets.controls', { ...getSetting('widgets.controls'), ...controls });
  }
}

export function moveToColumn(id: string, index: number, column = 'center') {
  const state = settingsStore.getState();
  const moved = findWidget(id);

  if (!moved) {
    return;
  }

  const others = items().filter((item) => item.id !== id);
  const stack = inColumn(others, column).filter((item) => isShown(state, item));
  const current = inColumn(items(), column).filter((item) => isShown(state, item));

  if (current.indexOf(moved) === Math.min(index, stack.length)) {
    return;
  }

  const next = stack[index];
  const last = stack.at(-1);

  const at = next ? others.indexOf(next) : last ? others.indexOf(last) + 1 : others.length;

  save(others.toSpliced(at, 0, { ...moved, position: null, column }));
}

export function setWidgetZoom(id: string, type: WidgetType, zoom: number) {
  if (isZoomable(type)) {
    setSetting(`${type}.zoom`, zoom, id);
  }
}

import type { Place, SetupState, StateWidget } from '@mue/widget-kit/setup';

import type { Settings } from '@/lib/settings';

import { pickLook } from '@/features/setups/api/look';
import { columnOf, inColumn, isShown, isSide } from '@/features/widgets/api/items';
import type { WidgetItem } from '@/features/widgets/settings';

const placeOf = (item: WidgetItem): Place => {
  const { position } = item;
  const column = columnOf(item);

  if (position) {
    return [position.anchor, position.x, position.y];
  }

  return isSide(column) ? column : 'center';
};

const describeWidget = (state: Settings, item: WidgetItem): StateWidget => {
  const { id, type, width, height, settings } = item;

  return { id, type, width, height, settings: settings ?? state[type] };
};

export function setupState(state: Settings, packs: string[] = []): SetupState {
  const shown = state.widgets.items.filter((item) => isShown(state, item));
  const groups = shown.filter(({ type }) => type === 'group').map(({ id }) => id);
  const { photo } = state.widgets.controls;

  const widgets = shown
    .filter((item) => item.position || !groups.includes(columnOf(item)))
    .map((item) => ({
      ...describeWidget(state, item),
      place: placeOf(item),
      ...(item.type === 'group' && {
        items: inColumn(shown, item.id).map((member) => describeWidget(state, member)),
      }),
    }));

  return {
    look: pickLook(state),
    packs,
    controls: { photo: [photo.anchor, photo.x, photo.y] },
    widgets,
  };
}

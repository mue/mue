import type { Place, SetupState, StateWidget } from '@mue/widget-kit/setup';

import type { Settings } from '@/lib/settings';

import { followedQuote } from '@/features/quote/api/links';
import { pickLook } from '@/features/setups/api/format/look';
import { numberQuotes } from '@/features/setups/api/format/quote-info';
import { columnOf, inColumn, isShown, isSide } from '@/features/widgets/api/items/read';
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

  const described = shown
    .filter((item) => item.position || !groups.includes(columnOf(item)))
    .map((item) => ({
      ...describeWidget(state, item),
      place: placeOf(item),
      ...(item.type === 'group' && {
        items: inColumn(shown, item.id).map((member) => describeWidget(state, member)),
      }),
    }));

  const members = described.flatMap((widget) => [widget, ...(widget.items ?? [])]);

  const followed = new Map(
    members
      .filter(({ type }) => type === 'quoteInfo')
      .map(({ id }) => [id, followedQuote(state, id)]),
  );

  const numbered = numberQuotes<StateWidget>(members, followed);

  const widgets = described.map((widget) => ({
    ...numbered(widget),
    ...(widget.items && { items: widget.items.map(numbered) }),
  }));

  return {
    look: pickLook(state),
    packs,
    controls: { photo: [photo.anchor, photo.x, photo.y] },
    widgets,
  };
}

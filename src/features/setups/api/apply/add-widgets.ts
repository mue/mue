import type { SetupWidget } from '@mue/widget-kit/setup';

import { getSetting, schema, setSetting, settingsStore } from '@/lib/settings';

import { shownQuotes } from '@/features/quote/api/links';
import { partsOf } from '@/features/setups/api/apply/apply';
import { cleanWidgets, completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { linkInfo } from '@/features/setups/api/read/quote-info';
import { stagger } from '@/features/widgets/api/items/add';
import { createCopy } from '@/features/widgets/api/items/create';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { WIDGETS } from '@/features/widgets/registry/registry';
import type { Position, WidgetItem } from '@/features/widgets/settings';

function createItem(widget: SetupWidget, place: Pick<WidgetItem, 'position' | 'column'>) {
  const type = typeOf(widget);
  const copy = createCopy(type, completeSettings(widget));

  return {
    ...copy,
    ...place,
    width: widget.width ?? copy.width,
    height: widget.height ?? copy.height,
  };
}

const FREE: Position = { anchor: 'top-left', x: 24, y: 96 };

function placeOf({ place, ...widget }: SetupWidget) {
  if (typeof place === 'string') {
    return { position: null, column: place };
  }

  const [anchor, x, y] = place ?? [];
  const usual = WIDGETS[typeOf(widget)].place;
  const stacks = !usual && !widget.items && widget.type in schema && typeOf(widget) !== 'embed';

  if (!anchor && stacks) {
    return { position: null, column: 'center' };
  }

  return { position: stagger(anchor ? { anchor, x: x!, y: y! } : (usual ?? FREE)) };
}

export function addWidgets(given: SetupWidget[]) {
  const legacy = getSetting('app.widgetStyle') === 'legacy';
  const { value: widgets } = cleanWidgets(given, legacy);

  const created = widgets.flatMap((widget) => {
    const item = createItem(widget, placeOf(widget));

    const members = (widget.items ?? []).map((member) => {
      return createItem(member, { position: null, column: item.id });
    });

    return [item, ...members];
  });

  const [shown = 'quote'] = shownQuotes(settingsStore.getState());

  const links = linkInfo(
    partsOf(widgets).map(({ widget }) => widget),
    created,
    shown,
  );

  const added = created.map((item) => {
    const quote = links.get(item.id);

    return quote ? { ...item, settings: { ...item.settings, quote } } : item;
  });

  const ids = new Set(added.map(({ id }) => id));

  setSetting('widgets.items', [...getSetting('widgets.items'), ...added]);
  added.filter(({ position }) => position).forEach(({ id }) => findSpace(id, true));

  const undo = () => {
    setSetting(
      'widgets.items',
      getSetting('widgets.items').filter(({ id }) => !ids.has(id)),
    );
  };

  return { id: added[0]?.id ?? '', undo };
}

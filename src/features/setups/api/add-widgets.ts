import type { SetupWidget } from '@mue/widget-kit/setup';

import { getSetting, schema, setSetting } from '@/lib/settings';

import { cleanWidgets, completeSettings, typeOf } from '@/features/setups/api/clean';
import { createCopy, stagger } from '@/features/widgets/api/items';
import { WIDGETS } from '@/features/widgets/definitions';
import { findSpace } from '@/features/widgets/editor/push';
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
  const { value: widgets } = cleanWidgets(given);

  const added = widgets.flatMap((widget) => {
    const item = createItem(widget, placeOf(widget));

    const members = (widget.items ?? []).map((member) => {
      return createItem(member, { position: null, column: item.id });
    });

    return [item, ...members];
  });

  const ids = new Set(added.map(({ id }) => id));

  setSetting('widgets.items', [...getSetting('widgets.items'), ...added]);
  added.filter(({ position }) => position).forEach(({ id }) => findSpace(id, true));

  return () => {
    setSetting(
      'widgets.items',
      getSetting('widgets.items').filter(({ id }) => !ids.has(id)),
    );
  };
}

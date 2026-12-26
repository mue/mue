import {
  withDefaults,
  type GroupMember,
  type Place,
  type Setup,
  type SetupWidget,
} from '@mue/widget-kit/setup';

import { schema, type Settings } from '@/lib/settings';

import { pick, pickLook } from '@/features/setups/api/apply/look';
import { keysOf, same, type Added } from '@/features/setups/api/apply/snapshot';
import { cleanSetup, completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { linkInfo } from '@/features/setups/api/read/quote-info';
import { keepOnScreen } from '@/features/setups/api/read/reachable';
import { createCopy } from '@/features/widgets/api/items/create';
import { isShown } from '@/features/widgets/api/items/read';
import { isPrimary, WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

type Values = Record<string, unknown>;
type Part = { widget: GroupMember; place?: Place; group?: GroupMember };

export type Applied = { state: Settings; added: Added };

const ALWAYS_THERE = 'settingsButton';

const settingsOf = (state: Settings, { type, settings }: WidgetItem): Values => {
  return { ...schema[type], ...(settings ?? state[type]) };
};

const titleOf = (type: WidgetType, settings: Values) => {
  return WIDGETS[type].titleOf?.(settings) ?? WIDGETS[type].title;
};

const contentIn = (widget: GroupMember) => {
  const content = keysOf(typeOf(widget), ['content']);

  return Object.keys(widget.settings ?? {}).filter((key) => content.includes(key));
};

export const partsOf = (widgets: SetupWidget[]): Part[] => {
  return widgets.flatMap((widget) => [
    { widget, place: widget.place ?? 'center' },
    ...(widget.items ?? []).map((item) => ({ widget: item, group: widget })),
  ]);
};

function matchItems(state: Settings, parts: Part[]) {
  const matches = new Map<Part, WidgetItem>();
  const taken = new Set<WidgetItem>();
  const { items } = state.widgets;

  const candidates = [
    ...items.filter((item) => isShown(state, item)),
    ...items.filter((item) => !isShown(state, item) && !item.hidden),
    ...items.filter((item) => item.hidden),
  ];

  const match = (accepts: (part: Part, item: WidgetItem) => boolean) => {
    for (const part of parts.filter((other) => !matches.has(other))) {
      const item = candidates.find((other) => {
        return other.type === part.widget.type && !taken.has(other) && accepts(part, other);
      });

      if (item) {
        matches.set(part, item);
        taken.add(item);
      }
    }
  };

  const sameContent = ({ widget }: Part, item: WidgetItem) => {
    const content = keysOf(typeOf(widget), ['content']);
    const settings = settingsOf(state, item);

    return same(pick(completeSettings(widget), content), pick(settings, content));
  };

  const sameKind = ({ widget }: Part, item: WidgetItem) => {
    const { type } = item;

    return titleOf(type, completeSettings(widget)) === titleOf(type, settingsOf(state, item));
  };

  match((part, item) => contentIn(part.widget).length > 0 && sameContent(part, item));
  match((part, item) => contentIn(part.widget).length === 0 && sameKind(part, item));
  match((part) => contentIn(part.widget).length === 0);

  return matches;
}

function positionFor({ widget, place, group }: Part, ids: Map<GroupMember, string>) {
  if (group) {
    return { position: null, column: ids.get(group) };
  }

  if (typeof place === 'string') {
    return { position: null, column: place };
  }

  const [anchor, x, y] = place!;
  const position = { anchor, x, y };
  const isButton = widget.type === ALWAYS_THERE;

  return {
    position: isButton ? keepOnScreen(position, completeSettings(widget).zoom as number) : position,
    column: undefined,
  };
}

const sizeFor = ({ widget }: Part) => {
  const size = WIDGETS[typeOf(widget)].size;

  return {
    width: widget.width ?? size?.width ?? null,
    height: widget.height ?? size?.height ?? null,
  };
};

function applyWidgets(state: Settings, widgets: SetupWidget[]): Applied {
  const parts = partsOf(widgets);
  const matches = matchItems(state, parts);
  const ids = new Map<GroupMember, string>();
  const sections: Record<string, Values> = {};
  const added: Added = {};

  const items = parts.map((part) => {
    const type = typeOf(part.widget);
    const settings = completeSettings(part.widget);
    const existing = matches.get(part);

    const item = existing ?? createCopy(type, settings);
    const look = {
      ...pick(settings, keysOf(type, ['look'])),
      ...(isPrimary(type) && { enabled: true }),
    };

    if (!existing) {
      added[item.id] = item.settings!;
    } else if (existing.settings === null) {
      sections[type] = { ...state[type], ...look };
    }

    ids.set(part.widget, item.id);

    return {
      ...item,
      ...positionFor(part, ids),
      ...sizeFor(part),
      hidden: undefined,
      settings: item.settings && { ...item.settings, ...look },
    };
  });

  const links = linkInfo(
    parts.map(({ widget }) => widget),
    items,
    'quote',
  );

  const linked = items.map((item) => {
    const quote = links.get(item.id);

    if (!quote) {
      return item;
    }

    if (item.settings === null) {
      sections[item.type] = { ...sections[item.type], quote };
      return item;
    }

    const settings = { ...item.settings, quote };

    if (item.id in added) {
      added[item.id] = settings;
    }

    return { ...item, settings };
  });

  const used = new Set(items.map(({ id }) => id));

  const others = state.widgets.items
    .filter(({ id }) => !used.has(id))
    .map((item) => {
      const { type, settings } = item;

      if (type === ALWAYS_THERE) {
        return item;
      }

      if (settings === null) {
        sections[type] ??= { ...state[type], enabled: false };
        return item;
      }

      return { ...item, hidden: true };
    });

  return {
    state: {
      ...state,
      ...sections,
      widgets: { ...state.widgets, items: [...linked, ...others] },
    },
    added,
  };
}

function applyLook(state: Settings, { look, controls }: Setup): Settings {
  const { background: defaults, ...app } = pickLook(schema);
  const { background, ...rest } = look ?? {};
  const photo = controls?.photo;

  return {
    ...state,
    app: { ...state.app, ...withDefaults(app, rest) },
    background: { ...state.background, ...withDefaults(defaults, background) },
    widgets: {
      ...state.widgets,
      controls: photo
        ? { photo: { anchor: photo[0], x: photo[1], y: photo[2] } }
        : schema.widgets.controls,
    },
  };
}

export function applySetup(state: Settings, given: Setup): Applied {
  const { value: setup } = cleanSetup(given);
  const looks = applyLook(state, setup);

  return setup.widgets ? applyWidgets(looks, setup.widgets) : { state: looks, added: {} };
}

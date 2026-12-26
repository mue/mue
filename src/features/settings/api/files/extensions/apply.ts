import { schema, type Settings } from '@/lib/settings';
import { same } from '@/utils/values/same';

import type {
  Imported,
  ImportedWidget,
  Values,
} from '@/features/settings/api/files/extensions/shared';
import { createCopy } from '@/features/widgets/api/items/create';
import { isSide } from '@/features/widgets/api/items/read';
import { groupSettings } from '@/features/widgets/group/group-widget';
import { isPrimary } from '@/features/widgets/registry/registry';
import type { Anchor, Position, WidgetItem } from '@/features/widgets/settings';

const EDGE = 16;
const ALWAYS_THERE = 'settingsButton';

const cornerOf = (anchor: Anchor): Position => ({
  anchor,
  x: anchor.includes('-') ? EDGE : 0,
  y: EDGE,
});

const baseLanguage = (code: string) => code.split('-')[0];

const isUntouched = (state: Settings, { type }: ImportedWidget) => {
  return (
    isPrimary(type) &&
    state.widgets.items.some(({ id }) => id === type) &&
    same({ ...state[type], enabled: true }, { ...schema[type], enabled: true })
  );
};

function placed(items: { item: WidgetItem; place: Anchor }[]) {
  const corners = new Set(items.map(({ place }) => place).filter((place) => !isSide(place)));

  const pinned = [...corners].flatMap((anchor) => {
    const members = items.filter(({ place }) => place === anchor).map(({ item }) => item);
    const position = cornerOf(anchor);

    if (members.length === 1) {
      return [{ ...members[0]!, position, column: undefined }];
    }

    const group = {
      ...createCopy('group', { ...groupSettings, background: 'none' }),
      position,
    };

    return [group, ...members.map((item) => ({ ...item, position: null, column: group.id }))];
  });

  const stacked = items
    .filter(({ place }) => isSide(place))
    .map(({ item, place }) => ({ ...item, position: null, column: place }));

  return [...stacked, ...pinned];
}

export function applyImported(state: Settings, imported: Imported): Settings {
  const sections: Record<string, Values> = {};
  let quote = 'quote';

  const items = imported.widgets.map((widget) => {
    const { type, place } = widget;
    const linked = type === 'quoteInfo' && { quote };
    const settings = { ...schema[type], ...widget.settings, ...linked };
    const primary = state.widgets.items.find(({ id }) => id === type);

    if (primary && !sections[type] && isUntouched(state, widget)) {
      sections[type] = { ...settings, enabled: true };
      quote = type === 'quote' ? primary.id : quote;

      return { item: primary, place };
    }

    const item = createCopy(type, settings);

    quote = type === 'quote' ? item.id : quote;
    return { item, place };
  });

  const used = new Set(items.map(({ item }) => item.id));

  const others = state.widgets.items
    .filter(({ id }) => !used.has(id))
    .map((item) => {
      if (item.type === ALWAYS_THERE) {
        return item;
      }

      if (item.settings === null) {
        sections[item.type] = { ...state[item.type], enabled: false };
        return item;
      }

      return { ...item, hidden: true };
    });

  const { language, ...app } = imported.app;
  const speaksIt = !language || baseLanguage(language) === baseLanguage(state.app.language);

  return {
    ...state,
    ...sections,
    app: { ...state.app, ...app, ...(!speaksIt && { language }) },
    background: { ...state.background, ...imported.background },
    widgets: { ...state.widgets, items: [...placed(items), ...others] },
  };
}

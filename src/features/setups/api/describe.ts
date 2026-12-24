import type { Dropped, GroupMember, Setup } from '@mue/widget-kit/setup';

import type { TranslationKey } from '@/lib/i18n';
import type { Settings } from '@/lib/settings';

import { applySetup, partsOf } from '@/features/setups/api/apply';
import { completeSettings, typeOf } from '@/features/setups/api/clean';
import { pickLook } from '@/features/setups/api/look';
import { keysOf, same } from '@/features/setups/api/snapshot';
import { cityName } from '@/features/time/cities';
import { isShown } from '@/features/widgets/api/items';
import { WIDGETS } from '@/features/widgets/definitions';

type Values = Record<string, unknown>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function describeText(value: string, language: string) {
  if (DAY.test(value)) {
    const date = new Date(`${value}T12:00:00`);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString(language, { dateStyle: 'medium' });
  }

  return /^https?:\/\//i.test(value) && URL.canParse(value)
    ? new URL(value).hostname.replace(/^www\./, '')
    : value;
}

function describeEntry(entry: unknown) {
  if (typeof entry !== 'object' || entry === null) {
    return entry;
  }

  const { name, title, quote, zone, url } = entry as Record<string, string | undefined>;
  const label = name || title || quote || (zone ? cityName({ zone, name: '' }) : undefined);
  const site = url && URL.canParse(url) && new URL(url).host.replace(/^www\./, '');

  return label && site && label !== site ? `${label} (${site})` : (label ?? url);
}

export function describeContent(value: unknown, language: string): string[] {
  const entries = Array.isArray(value) ? value.map(describeEntry) : [value];

  return entries
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
    .map((entry) => describeText(entry, language));
}

const isChoice = (widget: GroupMember, key: string) => {
  return key === 'recipe' || key in (WIDGETS[typeOf(widget)].choices ?? {});
};

export function contentOf(widget: GroupMember, language: string) {
  const content = keysOf(typeOf(widget), ['content']);

  return Object.entries(widget.settings ?? {})
    .filter(([key]) => content.includes(key) && !isChoice(widget, key))
    .flatMap(([, value]) => describeContent(value, language));
}

export const titleOf = (widget: GroupMember): TranslationKey => {
  const { title, titleOf: titleFor } = WIDGETS[typeOf(widget)];

  return titleFor?.(completeSettings(widget)) ?? title;
};

export const membersOf = (widgets: Setup['widgets'] = []) => {
  return partsOf(widgets).map(({ widget }) => widget);
};

const LOOKS = {
  theme: 'settings.appearance.theme.title',
  palette: 'settings.appearance.theme.title',
  accent: 'settings.appearance.accent',
  widgetStyle: 'settings.appearance.style.title',
  textShadow: 'settings.appearance.accessibility.text_shadow.title',
  widgetFont: 'common.appearance.font.title',
  widgetColour: 'common.appearance.color.title',
  surface: 'settings.appearance.cards',
  styles: 'settings.advanced.setup_styles.title',
  animations: 'settings.appearance.accessibility.animations',
  background: 'background.settings.title',
} as const;

export function changesOf(state: Settings, setup: Setup) {
  const { state: next } = applySetup(state, setup);

  const before = pickLook(state) as Values;
  const after = pickLook(next) as Values;

  const changed = Object.entries(LOOKS)
    .filter(([key]) => !same(before[key], after[key]))
    .map(([, title]) => title);

  const looks = [...new Set(changed)];

  const hidden = state.widgets.items.filter((item) => {
    const other = next.widgets.items.find(({ id }) => id === item.id);

    return isShown(state, item) && !(other && isShown(next, other));
  });

  return { looks, hidden: hidden.map(({ id }) => id) };
}

const LEFT_OUT = ['unknown-widget', 'recipe', 'unsafe'];

export const leftOut = (dropped: Dropped[] = []) => {
  return dropped.some(({ reason }) => LEFT_OUT.includes(reason));
};

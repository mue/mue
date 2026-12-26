import type { Dropped, GroupMember, Setup } from '@mue/widget-kit/setup';

import type { TranslationKey } from '@/lib/i18n';

import { partsOf } from '@/features/setups/api/apply/apply';
import { keysOf } from '@/features/setups/api/apply/snapshot';
import { completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { cityName } from '@/features/time/cities';
import { WIDGETS } from '@/features/widgets/registry/registry';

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

const LEFT_OUT = ['unknown-widget', 'recipe', 'unsafe'];

export const leftOut = (dropped: Dropped[] = []) => {
  return dropped.some(({ reason }) => LEFT_OUT.includes(reason));
};

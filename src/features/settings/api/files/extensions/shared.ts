import type { Settings } from '@/lib/settings';

import { suggestedLanguages } from '@/features/settings/api/languages';
import { isTimeZone } from '@/features/time/cities';
import type { WidgetType } from '@/features/widgets/registry/registry';
import type { Anchor } from '@/features/widgets/settings';

export type Values = Record<string, unknown>;

export type ImportedWidget = { type: WidgetType; place: Anchor; settings: Values };

export type Imported = {
  app: Partial<Settings['app']>;
  background: Partial<Settings['background']>;
  photos: string[];
  widgets: ImportedWidget[];
  skipped: number;
};

const UNSAFE_LINK = /^\s*(javascript|data|vbscript):/i;

export const record = (value: unknown): Values => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Values)
    : {};
};

export const records = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);
export const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const number = (value: unknown) => {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
};

export const within = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, Math.round(value)));
};

export function widget<T extends WidgetType>(
  type: T,
  place: Anchor,
  settings: Partial<Settings[T]> = {},
): ImportedWidget {
  return { type, place, settings };
}

export const zoneOf = (value: unknown) => {
  const zone = text(value);

  return isTimeZone(zone) ? zone : 'auto';
};

export function languageOf(value: unknown): Partial<Settings['app']> {
  const code = text(value).replace('_', '-');
  const language = code && suggestedLanguages([code])[0];

  return language ? { language: language.code } : {};
}

type SourceLink = { name: unknown; url: unknown; icon?: unknown; groupId?: string | null };

export function linksFrom(links: SourceLink[]) {
  return links
    .map(({ name, url, icon, groupId = null }) => ({
      name: text(name).trim(),
      url: text(url).trim(),
      icon: /^https?:/i.test(text(icon)) ? text(icon) : '',
      groupId,
    }))
    .filter(({ url }) => url && !UNSAFE_LINK.test(url))
    .map((link, order) => ({
      ...link,
      key: crypto.randomUUID(),
      name: link.name || (URL.canParse(link.url) && new URL(link.url).hostname) || link.url,
      iconType: link.icon ? 'custom_url' : 'auto',
      order,
    }));
}

export function notesFrom(texts: string[]) {
  const [first, ...others] = texts
    .filter((note) => note.trim())
    .map((note, index) => ({ id: `imported-${index}`, text: note, pinned: false }));

  return { ...first, others };
}

const padded = (value: number) => String(value).padStart(2, '0');

export function dateFrom(value: unknown) {
  const date = new Date(value as string | number);

  if (Number.isNaN(date.getTime())) {
    return {};
  }

  return {
    date: [date.getFullYear(), padded(date.getMonth() + 1), padded(date.getDate())].join('-'),
    time: `${padded(date.getHours())}:${padded(date.getMinutes())}`,
  };
}

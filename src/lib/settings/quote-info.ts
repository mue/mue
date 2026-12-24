import { schema, type Settings } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';

import { pairGroup, pairUp } from '@/features/widgets/api/pairs';
import { widgetSettings, type WidgetItem } from '@/features/widgets/settings';

type Values = Record<string, unknown>;
type Added = Record<string, Values>;

export type OldQuote = Values & {
  authorDetails?: boolean;
  authorImage?: boolean;
  authorLink?: boolean;
};

const MAIN = 'quoteInfo';

export const withoutAuthor = (quote: OldQuote): Values => {
  const { authorDetails: _, authorImage: _image, authorLink: _link, ...rest } = quote;

  return rest;
};

const defined = (values: Values) => {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
};

export function infoLook(
  { authorImage, authorLink, zoom, font, colour }: OldQuote,
  legacy: boolean,
) {
  return defined({
    image: authorImage,
    link: authorLink,
    ...(legacy && { zoom, font, colour }),
  });
}

const isOn = (quote: OldQuote) => (quote.enabled ?? true) && (quote.authorDetails ?? true);

function infoFor(quote: WidgetItem, settings: OldQuote, legacy: boolean): WidgetItem | null {
  if (settings.authorDetails === false) {
    return null;
  }

  return {
    id: `${MAIN}-${quote.id}`,
    type: 'quoteInfo',
    position: null,
    column: quote.column,
    width: null,
    height: null,
    hidden: quote.hidden,
    settings: {
      ...structuredClone(schema.quoteInfo),
      ...infoLook(settings, legacy),
      enabled: true,
      quote: quote.id,
    },
  };
}

export function separateItems(items: WidgetItem[], section: OldQuote, legacy: boolean) {
  const main = widgetSettings.items.find(({ id }) => id === MAIN)!;
  const before = items.filter(({ type }) => type !== 'quoteInfo');
  const added: { quote: string; info: string }[] = [];

  const separated = before.flatMap((item) => {
    if (item.type !== 'quote') {
      return [item];
    }

    if (item.settings === null) {
      if (isOn(section)) {
        added.push({ quote: item.id, info: MAIN });
      }

      return [item, { ...main, column: item.column }];
    }

    const info = infoFor(item, item.settings, legacy);
    const quote = { ...item, settings: withoutAuthor(item.settings) };

    if (!info) {
      return [quote];
    }

    added.push({ quote: item.id, info: info.id });
    return [quote, info];
  });

  const complete = separated.some(({ id }) => id === MAIN) ? separated : [...separated, main];

  return added.reduce((current, { quote, info }) => {
    const hidden = items.find(({ id }) => id === quote)?.hidden;

    return pairUp(current, quote, info, { ...pairGroup(quote), ...(hidden && { hidden }) });
  }, complete);
}

const sectionFor = (quote: OldQuote, legacy: boolean) => ({
  ...schema.quoteInfo,
  ...infoLook(quote, legacy),
  enabled: isOn(quote),
});

type Placed = Omit<WidgetItem, 'type'> & { type?: WidgetItem['type'] };

type Backup = {
  before: { look: { widgetStyle?: string }; items: Placed[]; sections: Record<string, Values> };
  added: Added;
  shown?: string[];
};

const isBackup = (value: unknown): value is Backup => {
  return typeof value === 'object' && value !== null && 'before' in value;
};

function separateBackup(backup: Backup, current: WidgetItem[]): Backup {
  const { before, added, shown } = backup;
  const { look, sections } = before;
  const quote = sections.quote ?? {};
  const legacy = look.widgetStyle === 'legacy';
  const types = new Map(current.map(({ id, type }) => [id, type]));

  const typed = before.items.map((item) => {
    const type = types.get(item.id) ?? (item.id.split('-')[0] as WidgetItem['type']);

    return { ...item, type };
  });

  const items = separateItems(typed, quote, legacy);
  const quotes = Object.keys(added).filter((id) => types.get(id) === 'quote');
  const known = new Set(typed.map(({ id }) => id));

  const extra = current.filter(({ id, settings }) => {
    return quotes.some((other) => settings?.quote === other || id === pairGroup(other).id);
  });

  const isLinked = ({ id, settings }: WidgetItem) => {
    return (
      !known.has(id) && shown?.some((other) => id === `group-${other}` || settings?.quote === other)
    );
  };

  const linked = current.filter(isLinked).map(({ id }) => id);
  const main = shown?.includes('quote') ? [MAIN] : [];

  return {
    ...backup,
    before: {
      ...before,
      items,
      sections: {
        ...sections,
        quote: withoutAuthor(quote),
        quoteInfo: sectionFor(quote, legacy),
      },
    },
    added: {
      ...Object.fromEntries(Object.entries(added).map(([id, old]) => [id, withoutAuthor(old)])),
      ...Object.fromEntries(extra.map(({ id, settings }) => [id, settings!])),
    },
    ...(shown && { shown: [...new Set([...shown, ...main, ...linked])] }),
  };
}

export function separateQuoteInfo(values: StoredValues): StoredValues {
  if ('settings:quoteInfo' in values) {
    return {};
  }

  const quote = (values['settings:quote'] ?? {}) as OldQuote;
  const app = values['settings:app'] as Partial<Settings['app']> | undefined;
  const widgets = values['settings:widgets'] as Partial<Settings['widgets']> | undefined;
  const legacy = app?.widgetStyle === 'legacy';

  const items = separateItems(widgets?.items ?? widgetSettings.items, quote, legacy);
  const backup = values['library:presetBackup'];

  return {
    'settings:quoteInfo': sectionFor(quote, legacy),
    'settings:widgets': { ...widgets, items },
    ...('settings:quote' in values && { 'settings:quote': withoutAuthor(quote) }),
    ...(isBackup(backup) && { 'library:presetBackup': separateBackup(backup, items) }),
  };
}

export function withQuoteInfo(settings: object) {
  const values = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  const separated = Object.entries(separateQuoteInfo(values)).map(([key, value]) => {
    return [key.slice('settings:'.length), value];
  });

  return { ...settings, ...Object.fromEntries(separated) };
}

const PREFIX = 'sync:';

export function withSyncedInfo(items: Record<string, unknown>) {
  const { authorDetails, authorImage, authorLink } = Object.fromEntries(
    ['authorDetails', 'authorImage', 'authorLink'].map((key) => [
      key,
      items[`${PREFIX}quote.${key}`],
    ]),
  );

  if (`${PREFIX}quoteInfo.enabled` in items || authorDetails === undefined) {
    return items;
  }

  const enabled = authorDetails === true && items[`${PREFIX}quote.enabled`] !== false;

  return {
    ...items,
    [`${PREFIX}quoteInfo.enabled`]: enabled,
    [`${PREFIX}quoteInfo.image`]: authorImage,
    [`${PREFIX}quoteInfo.link`]: authorLink,
  };
}

import type { GroupMember, SetupWidget } from '@mue/widget-kit/setup';

import { infoLook, withoutAuthor, type OldQuote } from '@/lib/settings/upgrades/quote-info';

type Values = Record<string, unknown>;

const flatten = (widgets: SetupWidget[]): GroupMember[] => {
  return widgets.flatMap((widget) => [widget, ...(widget.items ?? [])]);
};

const indexIn = (quotes: unknown[], { quote }: Values = {}) => {
  return typeof quote === 'number' && quote in quotes ? quote : 0;
};

export function separateInfo(widgets: SetupWidget[], legacy: boolean): SetupWidget[] {
  const all = flatten(widgets);
  const quotes = all.filter(({ type }) => type === 'quote');

  const followed = all
    .filter(({ type }) => type === 'quoteInfo')
    .map(({ settings }) => indexIn(quotes, settings));

  const separate = <T extends GroupMember>(widget: T): (T | GroupMember)[] => {
    const index = quotes.indexOf(widget);
    const settings: OldQuote = widget.settings ?? {};

    if (index === -1 || settings.authorDetails === false || followed.includes(index)) {
      return [widget];
    }

    const rest = withoutAuthor(settings);

    return [
      { ...widget, ...(widget.settings && { settings: rest }) },
      {
        type: 'quoteInfo',
        settings: { ...infoLook(settings, legacy), ...(index && { quote: index }) },
      },
    ];
  };

  return widgets.flatMap((widget): SetupWidget[] => {
    if (widget.items) {
      return [{ ...widget, items: widget.items.flatMap(separate) }];
    }

    const { place, ...member } = widget;
    const parts = separate(widget);

    if (parts.length < 2 || place === undefined) {
      return parts;
    }

    if (typeof place === 'string') {
      return parts.map((part) => ({ ...part, place }));
    }

    const [quote, info] = parts;
    const { place: _, ...inside } = { ...member, ...quote } as SetupWidget;

    return [{ type: 'group', place, settings: { background: 'none' }, items: [inside, info!] }];
  });
}

export function numberQuotes<T extends { id: string; type: string; settings: Values }>(
  members: T[],
  followed: Map<string, string | null>,
) {
  const quotes = members.filter(({ type }) => type === 'quote').map(({ id }) => id);
  const links = members.flatMap(({ id }) => followed.get(id) ?? []);

  return (member: T): T => {
    const { id, type, settings } = member;

    if (type === 'quote') {
      return { ...member, settings: { ...settings, authorDetails: links.includes(id) } };
    }

    return type === 'quoteInfo'
      ? {
          ...member,
          settings: { ...settings, quote: Math.max(0, quotes.indexOf(followed.get(id) ?? '')) },
        }
      : member;
  };
}

type Linked = { id: string; type: string };

export function linkInfo(members: GroupMember[], items: Linked[], fallback: string) {
  const quotes = items.filter(({ type }) => type === 'quote').map(({ id }) => id);

  return new Map(
    items.flatMap(({ id, type }, index) => {
      return type === 'quoteInfo'
        ? [[id, quotes[indexIn(quotes, members[index]?.settings)] ?? fallback] as const]
        : [];
    }),
  );
}

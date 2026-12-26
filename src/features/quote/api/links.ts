import type { Settings } from '@/lib/settings';
import { readScoped } from '@/lib/settings';

import { isShown } from '@/features/widgets/api/items/read';
import type { WidgetItem } from '@/features/widgets/settings';

const shownOf = (state: Settings, type: WidgetItem['type']) => {
  return state.widgets.items.filter((item) => item.type === type && isShown(state, item));
};

export const shownQuotes = (state: Settings) => shownOf(state, 'quote').map(({ id }) => id);

export const linkOf = (state: Settings, info: string) => {
  return readScoped(state, 'quoteInfo.quote', info) as string;
};

export function followedQuote(state: Settings, info: string) {
  const quotes = shownQuotes(state);
  const link = linkOf(state, info);

  return quotes.includes(link) ? link : (quotes[0] ?? null);
}

export const followersOf = (state: Settings, quote: string) => {
  return shownOf(state, 'quoteInfo').filter(({ id }) => linkOf(state, id) === quote);
};

export function quoteFor(state: Settings, id: string | null) {
  const type = state.widgets.items.find((item) => item.id === id)?.type;

  return id !== null && type === 'quoteInfo' ? followedQuote(state, id) : id;
}

export function quoteWithoutInfo(state: Settings) {
  const quotes = shownQuotes(state);
  const followed = shownOf(state, 'quoteInfo').map(({ id }) => followedQuote(state, id));

  return quotes.find((id) => !followed.includes(id)) ?? quotes[0] ?? 'quote';
}

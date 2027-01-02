import { isDue } from '@/lib/frequency-manager';
import { getLanguage } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';
import { same } from '@/utils/values/same';

import { getLibrary, isPackActive, isPackEnabled, packId } from '@/features/marketplace/library';
import { quoteDetail } from '@/features/quote/api/quote-detail';
import {
  fetchAuthorFromWikidata,
  knownFromWikidata,
  type WikidataAuthor,
} from '@/features/quote/api/wikidata-author-fetcher';
import offlineQuotes from '@/features/quote/offline-quotes.json';
import { type CustomQuote, JUST_A_NAME } from '@/features/quote/settings';
import { quoteSlot, quoteState, setQuoteSlot } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';

export type AuthorData = {
  authorimg: string | null;
  authorimglicense: string | null;
  authorOccupation: string | null;
  authorDescription: string | null;
  authorlink: string | null;
};

export type QuoteData = Partial<AuthorData> & {
  quote?: string;
  author?: string;
  realAuthor?: string | null;
  packName?: string | null;
  packId?: string | null;
  fallbackauthorimg?: string;
  needsAuthorData?: boolean;
  person?: string;
  noQuote?: boolean;
};

type PackQuote = { quote: string; author?: string; noAuthorImg?: boolean };

const RECENT_LIMIT = 20;

const NO_QUOTE: QuoteData = { noQuote: true };

const noAuthor: AuthorData = {
  authorimg: null,
  authorimglicense: null,
  authorOccupation: null,
  authorDescription: null,
  authorlink: null,
};

const random = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]!;

const inQuotes = (quote = '') => `"${quote}"`;

function preparedElsewhere(scope: string | null) {
  const { prepared, copies } = quoteState.getState();
  const own = quoteSlot(quoteState.getState(), scope).prepared;

  return [prepared, ...Object.values(copies).map((slot) => slot.prepared)]
    .filter((quote) => quote && quote !== own)
    .map((quote) => quote!.quote);
}

function pickNext<T extends { quote?: string }>(items: T[], scope: string | null, ahead: boolean) {
  const { recent } = quoteState.getState();
  const { prepared } = quoteSlot(quoteState.getState(), scope);
  const elsewhere = preparedElsewhere(scope);

  const fresh = items.filter((item) => !recent.includes(item.quote ?? ''));
  const unclaimed = fresh.filter((item) => !elsewhere.includes(inQuotes(item.quote)));
  const choices = [unclaimed, fresh, items].find((list) => list.length)!;

  const ready = prepared && items.find((item) => inQuotes(item.quote) === prepared.quote);
  const selected = ready || random(choices);

  if (ahead) {
    return selected;
  }

  quoteState.setState((state) => ({
    recent: [selected.quote ?? '', ...state.recent.filter((item) => item !== selected.quote)].slice(
      0,
      RECENT_LIMIT,
    ),
  }));

  return selected;
}

const isHiddenQuote = (quote: string) => getSetting('quote.exclude').includes(quote);

function shownOnly<T extends { quote: string }>(quotes: T[]) {
  const shown = quotes.filter(({ quote }) => !isHiddenQuote(quote));

  return shown.length ? shown : quotes;
}

function offlineQuote(): QuoteData {
  const { quote, author } = random(shownOnly(offlineQuotes));

  return { quote: `"${quote}"`, author, needsAuthorData: false };
}

const authorLanguage = () => getLanguage().split('-')[0];

export async function getAuthorData(author: string, person?: string): Promise<AuthorData> {
  if (!author || author === 'Unknown') {
    return noAuthor;
  }

  return toAuthorData(await fetchAuthorFromWikidata(author, authorLanguage(), person));
}

export function knownAuthor(author: string, person?: string) {
  const known = knownFromWikidata(author, authorLanguage(), person);

  return known === undefined ? undefined : toAuthorData(known);
}

function toAuthorData(result: WikidataAuthor | null): AuthorData {
  if (!result) {
    return noAuthor;
  }

  return {
    authorimg: result.imageUrl || null,
    authorimglicense: result.imageLicense || null,
    authorOccupation: result.occupation || null,
    authorDescription: result.description || null,
    authorlink: result.wikipediaLink || null,
  };
}

export function withAuthor(quote: QuoteData, author: AuthorData | undefined): QuoteData {
  if (!author) {
    return { ...quote, authorimg: quote.authorimg ?? quote.fallbackauthorimg ?? null };
  }

  if (author.authorimg || !quote.fallbackauthorimg) {
    return { ...quote, ...author };
  }

  return { ...quote, ...author, authorimg: quote.fallbackauthorimg, authorimglicense: null };
}

export const quoteText = ({ quote, author }: QuoteData) => `${quote} - ${author}`;

const toCustomQuote = ({ quote, author, person }: CustomQuote): QuoteData => ({
  quote: `"${quote}"`,
  author: author || 'Unknown',
  needsAuthorData: person !== JUST_A_NAME,
  ...(person && { person }),
});

export function selectQuote(scope: string | null = null, ahead = false): QuoteData {
  if (getSetting('quote.type', scope) === 'custom') {
    const valid = getSetting('quote.custom', scope).filter((quote) => quote.quote.trim() !== '');

    if (!valid.length) {
      return NO_QUOTE;
    }

    return toCustomQuote(pickNext(valid, scope, ahead));
  }

  if (getSetting('app.offlineMode')) {
    return ahead ? NO_QUOTE : offlineQuote();
  }

  const packs = getLibrary().installed.filter(
    (item) => item.type === 'quotes' && isPackEnabled(item),
  );

  const { waitingPack } = quoteState.getState();
  const waiting = packs.filter((item) => item.quotes?.length && packId(item) === waitingPack?.id);

  const pool = (waiting.length ? waiting : packs).flatMap((item) =>
    ((item.quotes ?? []) as PackQuote[])
      .filter(({ quote }) => !isHiddenQuote(quote))
      .map((quote) => ({
        ...quote,
        fallbackauthorimg: item.icon_url,
        packName: item.display_name || item.name,
        packId: item.id ?? null,
        noAuthorImg: item.noAuthorImg || quote.noAuthorImg,
      })),
  );

  if (!pool.length) {
    return ahead ? NO_QUOTE : offlineQuote();
  }

  const data = pickNext(pool, scope, ahead);
  const hasAuthor = Boolean(data.author?.trim());

  return {
    quote: `"${data.quote}"`,
    author: hasAuthor ? data.author : data.packName,
    realAuthor: hasAuthor ? data.author : null,
    fallbackauthorimg: data.fallbackauthorimg,
    packName: data.packName,
    packId: data.packId,
    needsAuthorData: hasAuthor && !data.noAuthorImg,
  };
}

export function prepareQuote(scope: string) {
  const { favourite, prepared = null } = quoteSlot(quoteState.getState(), scope);
  const next = favourite ? null : selectQuote(scope, true);
  const kept = next?.noQuote ? null : next;

  if (!same(kept, prepared)) {
    setQuoteSlot(scope, { prepared: kept });
  }

  return kept;
}

export function loadQuote(scope: string | null = null) {
  const { favourite } = quoteSlot(quoteState.getState(), scope);
  const quote = favourite ?? selectQuote(scope);

  const source = getSetting('quote.type', scope);

  setQuoteSlot(scope, { current: quote, source, startTime: Date.now(), prepared: null });

  if (source === 'quote_pack') {
    quoteState.setState({ waitingPack: null });
  }

  if (source !== 'custom' && !favourite && !quote.noQuote) {
    postEvent('quote', 'Shown', quoteDetail(quote));
  }

  return quote;
}

const kept = new Map<string, QuoteData>();

function canShowAgain({ quote, packId, noQuote }: QuoteData, scope: string | null) {
  if (noQuote || (packId && !isPackActive(packId))) {
    return false;
  }

  if (getSetting('quote.type', scope) === 'custom') {
    return getSetting('quote.custom', scope).some((own) => inQuotes(own.quote) === quote);
  }

  return true;
}

export function changeQuoteSource(scope: string | null = null) {
  const { current, favourite } = quoteSlot(quoteState.getState(), scope);
  const source = getSetting('quote.type', scope);
  const previous = source === 'custom' ? 'quote_pack' : 'custom';

  if (favourite) {
    return;
  }

  if (current) {
    kept.set(`${scope}:${previous}`, current);
  }

  const back = kept.get(`${scope}:${source}`);

  if (back && canShowAgain(back, scope)) {
    setQuoteSlot(scope, { current: back, source, prepared: null });
  } else {
    loadQuote(scope);
  }
}

export function editShownQuote(scope: string | null, previous: CustomQuote, next: CustomQuote) {
  const { current, favourite } = quoteSlot(quoteState.getState(), scope);

  if (favourite) {
    return;
  }

  const shown = toCustomQuote(previous);

  if (current?.quote !== shown.quote || current?.author !== shown.author) {
    if (current?.noQuote) {
      loadQuote(scope);
    }

    return;
  }

  if (next.quote.trim()) {
    setQuoteSlot(scope, { current: toCustomQuote(next) });
  } else {
    loadQuote(scope);
  }
}

export function shouldReplaceQuoteOnOpen(scope: string | null = null) {
  const state = quoteState.getState();
  const { current, source, favourite, startTime } = quoteSlot(state, scope);
  const switched = Boolean(source) && source !== getSetting('quote.type', scope);

  return (
    !current ||
    (switched && !favourite) ||
    isDue(getSetting('quote.frequency', scope), startTime) ||
    (state.waitingPack !== null && getSetting('quote.type', scope) === 'quote_pack') ||
    Boolean(current.packId && !isPackActive(current.packId))
  );
}

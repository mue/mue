import variables from 'config/variables';
import { getSetting } from 'lib/settings';
import { QueueManager } from 'utils/backgroundQueue';
import { resetStartTime, shouldUpdateByFrequency } from 'utils/frequencyManager';
import { fetchAuthorFromWikidata } from 'utils/wikidata/wikidataAuthorFetcher';
import offlineQuotes from '../offline_quotes.json';

export type AuthorData = {
  authorimg: string | null;
  authorimglicense: string | null;
  authorOccupation: string | null;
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
  noQuote?: boolean;
};

type PackQuote = { quote: string; author?: string; noAuthorImg?: boolean };
type InstalledItem = {
  type: string;
  id?: string;
  name: string;
  display_name?: string;
  icon_url?: string;
  noAuthorImg?: boolean;
  quotes: PackQuote[];
};

const noAuthor: AuthorData = {
  authorimg: null,
  authorimglicense: null,
  authorOccupation: null,
  authorlink: null,
};

const random = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]!;

function offlineQuote(): QuoteData {
  const { quote, author } = random(offlineQuotes);
  return {
    quote: `"${quote}"`,
    author,
    authorlink: null,
    packName: null,
    packId: null,
    realAuthor: null,
    needsAuthorData: false,
  };
}

export async function getAuthorData(author: string): Promise<AuthorData> {
  if (!getSetting('authorImg') || author === 'Unknown') return noAuthor;
  try {
    const result = (await fetchAuthorFromWikidata(
      author,
      variables.languagecode.split('_')[0],
    )) as {
      imageUrl?: string;
      imageLicense?: string;
      occupation?: string;
      wikipediaLink?: string;
    } | null;
    if (!result) return noAuthor;
    return {
      authorimg: result.imageUrl || null,
      authorimglicense: result.imageLicense || null,
      authorOccupation: result.occupation || null,
      authorlink: result.wikipediaLink || null,
    };
  } catch (error) {
    console.error('Error fetching author data from Wikidata:', error);
    return noAuthor;
  }
}

function customQuotes(): { quote?: string; author?: string }[] {
  try {
    return JSON.parse(localStorage.getItem('customQuote') ?? 'null') ?? [];
  } catch {
    return [
      {
        quote: localStorage.getItem('customQuote') ?? '',
        author: localStorage.getItem('customQuoteAuthor') ?? '',
      },
    ];
  }
}

export function selectQuote(): QuoteData {
  let type = getSetting('quoteType');
  if (type === 'api') {
    type = 'quote_pack';
    localStorage.setItem('quoteType', 'quote_pack');
  }

  if (type === 'custom') {
    const valid = customQuotes().filter((quote) => quote.quote && quote.quote.trim() !== '');
    if (!valid.length) return { noQuote: true };
    const selected = random(valid);
    return {
      quote: `"${selected.quote}"`,
      author: selected.author || 'Unknown',
      authorlink: null,
      packName: null,
      packId: null,
      realAuthor: null,
      needsAuthorData: true,
      noQuote: false,
    };
  }

  if (getSetting('offlineMode')) return offlineQuote();

  const enabled = getSetting('enabledPacks');
  const pool = (getSetting('installed') as InstalledItem[])
    .filter((item) => item.type === 'quotes' && enabled[item.id || item.name] !== false)
    .flatMap((item) =>
      item.quotes.map((quote) => ({
        ...quote,
        fallbackauthorimg: item.icon_url,
        packName: item.display_name || item.name,
        packId: item.id ?? null,
        noAuthorImg: item.noAuthorImg || quote.noAuthorImg,
      })),
    );

  if (!pool.length) return offlineQuote();

  const data = random(pool);
  const hasAuthor = Boolean(data.author && data.author.trim() !== '');
  return {
    quote: `"${data.quote}"`,
    author: hasAuthor ? data.author : data.packName,
    realAuthor: hasAuthor ? data.author : null,
    authorlink: null,
    fallbackauthorimg: data.fallbackauthorimg,
    packName: data.packName,
    packId: data.packId,
    needsAuthorData: hasAuthor && !data.noAuthorImg,
  };
}

export async function withAuthor(quote: QuoteData): Promise<QuoteData> {
  if (quote.noQuote || !quote.needsAuthorData) return quote;
  const author = await getAuthorData(quote.realAuthor || quote.author || '');
  if (author.authorimg || !quote.fallbackauthorimg) return { ...quote, ...author };
  return {
    ...quote,
    authorimg: quote.fallbackauthorimg,
    authorimglicense: null,
    authorOccupation: author.authorOccupation,
    authorlink: author.authorlink || quote.authorlink || null,
  };
}

function prefetch(queue: QueueManager<QuoteData>) {
  setTimeout(() => {
    Promise.all(
      Array.from({ length: queue.getSpaceNeeded() }, () => {
        const raw = selectQuote();
        return raw.noQuote ? null : withAuthor(raw);
      }),
    )
      .then((quotes) => {
        const valid = quotes.filter(Boolean);
        if (valid.length) queue.push(valid as QuoteData[]);
      })
      .catch((error) => console.error('Failed to prefetch quotes:', error));
  }, 100);
}

export async function loadQuote(show: (quote: QuoteData) => void) {
  if (localStorage.getItem('quoteQueue') === null) localStorage.setItem('quoteQueue', '[]');
  if (localStorage.getItem('quotePrefetchEnabled') === null) {
    localStorage.setItem('quotePrefetchEnabled', 'true');
  }

  if (!shouldUpdateByFrequency('quote')) {
    try {
      const cached = JSON.parse(localStorage.getItem('currentQuote') ?? 'null');
      if (cached) return show(cached);
    } catch {
      console.warn('Ignoring an unreadable cached quote');
    }
  }

  const favourite = getSetting('favouriteQuote');
  if (favourite) {
    const [quote, author = ''] = favourite.split(' - ');
    show({ quote, author, ...noAuthor });
    const data = await getAuthorData(author);
    return show({ quote, author, ...data });
  }

  const queue = new QueueManager<QuoteData>('quoteQueue', 3);
  let current: QuoteData;
  if (queue.getQueue().length > 0) {
    current = queue.shift() as QuoteData;
    show(current);
  } else {
    current = selectQuote();
    if (current.noQuote) return show({ noQuote: true });
    if (current.needsAuthorData) {
      show({
        ...current,
        authorimg: current.fallbackauthorimg || null,
        authorimglicense: null,
        authorOccupation: null,
      });
      const raw = current;
      setTimeout(() => withAuthor(raw).then(show), 0);
    } else {
      show(current);
    }
  }

  try {
    localStorage.setItem('currentQuote', JSON.stringify(current));
    resetStartTime('quote');
  } catch (error) {
    console.warn('Could not save currentQuote to localStorage:', error);
  }

  if (queue.needsPrefetch() && !getSetting('offlineMode')) prefetch(queue);
}

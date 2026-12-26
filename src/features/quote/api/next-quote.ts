import { queryClient } from '@/lib/query';
import { readScoped, settingsStore, type Settings } from '@/lib/settings';
import { keepReady } from '@/utils/page/keep-ready';
import { savesData } from '@/utils/page/saves-data';

import { libraryStore } from '@/features/marketplace/library';
import { authorQuery } from '@/features/quote/api/author-query';
import { followedQuote, shownQuotes } from '@/features/quote/api/links';
import { prepareQuote, type QuoteData } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';
import { isShown } from '@/features/widgets/api/items/read';

const AFTER_THIS_QUOTE = 1000;

const loaded = new Set<string>();

function showsPicture(state: Settings, quote: string) {
  return state.widgets.items.some((item) => {
    return (
      item.type === 'quoteInfo' &&
      isShown(state, item) &&
      followedQuote(state, item.id) === quote &&
      readScoped(state, 'quoteInfo.image', item.id) === true
    );
  });
}

async function lookUpAhead({ author, realAuthor, person, needsAuthorData }: QuoteData) {
  const name = realAuthor || author;

  if (!name || !needsAuthorData) {
    return;
  }

  const { authorimg } = await queryClient.fetchQuery(authorQuery(name, person));

  if (authorimg && !loaded.has(authorimg)) {
    loaded.add(authorimg);
    new Image().src = authorimg;
  }
}

export async function readyNextQuotes() {
  for (const id of shownQuotes(settingsStore.getState())) {
    const next = prepareQuote(id);

    if (next && !savesData() && showsPicture(settingsStore.getState(), id)) {
      await lookUpAhead(next);
    }
  }
}

export function keepNextQuotesReady() {
  const settingsChanged = (changed: () => void) => {
    return settingsStore.subscribe((state, previous) => {
      const sections = ['app', 'quote', 'quoteInfo', 'widgets'] as const;

      if (sections.some((section) => state[section] !== previous[section])) {
        changed();
      }
    });
  };

  return keepReady(
    [quoteState.subscribe, libraryStore.subscribe, settingsChanged],
    readyNextQuotes,
    AFTER_THIS_QUOTE,
  );
}

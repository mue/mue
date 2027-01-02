import { queryClient } from '@/lib/query';
import { readScoped, type Settings, settingsStore } from '@/lib/settings';
import { keepReady } from '@/utils/page/keep-ready';
import { savesData } from '@/utils/page/saves-data';

import { libraryStore } from '@/features/marketplace/library';
import { authorQuery } from '@/features/quote/api/author-query';
import { followedQuote, shownQuotes } from '@/features/quote/api/links';
import { PORTRAIT_SIZE, portraitUrl } from '@/features/quote/api/portrait-url';
import { prepareQuote, type QuoteData } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';
import { isShown } from '@/features/widgets/api/items/read';

const AFTER_THIS_QUOTE = 1000;

const loaded = new Set<string>();

function pictureSizes(state: Settings, quote: string) {
  const showing = state.widgets.items.filter((item) => {
    return (
      item.type === 'quoteInfo' &&
      isShown(state, item) &&
      followedQuote(state, item.id) === quote &&
      readScoped(state, 'quoteInfo.image', item.id) === true
    );
  });

  return showing.map((item) => {
    const zoom = readScoped(state, 'quoteInfo.zoom', item.id) as number;

    return (PORTRAIT_SIZE * zoom * state.app.widgetSize) / 10_000;
  });
}

async function lookUpAhead(next: QuoteData, sizes: number[]) {
  const { author, realAuthor, person, needsAuthorData } = next;
  const name = realAuthor || author;

  if (!name || !needsAuthorData) {
    return;
  }

  const { authorimg } = await queryClient.fetchQuery(authorQuery(name, person));

  if (!authorimg) {
    return;
  }

  for (const url of sizes.map((size) => portraitUrl(authorimg, size))) {
    if (!loaded.has(url)) {
      loaded.add(url);
      new Image().src = url;
    }
  }
}

export async function readyNextQuotes() {
  for (const id of shownQuotes(settingsStore.getState())) {
    const next = prepareQuote(id);
    const sizes = pictureSizes(settingsStore.getState(), id);

    if (next && !savesData() && sizes.length > 0) {
      await lookUpAhead(next, sizes);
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

import { browser } from 'wxt/browser';

import { readScoped, settingsStore, type Settings } from '@/lib/settings';
import { catchUp, flushStorage } from '@/lib/storage/persisted';
import { same } from '@/utils/values/same';

import { BookmarkService } from '@/features/quicklinks/api/browser/bookmark-service';
import { matchBookmarks } from '@/features/quicklinks/api/browser/match-bookmarks';
import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/links/quicklinks-utils';
import { bookmarkState } from '@/features/quicklinks/state';
import { isShown } from '@/features/widgets/api/items/read';

const SETTLE = 500;

const syncingIds = (state: Settings) => {
  return state.widgets.items
    .filter((item) => item.type === 'quicklinks' && isShown(state, item))
    .map(({ id }) => id)
    .filter((id) => readScoped(state, 'quicklinks.syncBookmarks', id));
};

const alone = <T>(action: () => Promise<T>): Promise<T> => {
  return navigator.locks
    ? (navigator.locks.request('mue-bookmarks', action) as Promise<T>)
    : action();
};

export function syncBookmarks(only?: string) {
  return alone(async () => {
    const bookmarks = await BookmarkService.getBookmarks();

    await catchUp([settingsStore, bookmarkState]);

    const state = settingsStore.getState();
    const ids = only ? [only] : syncingIds(state);
    const total = { imported: 0, updated: 0, removed: 0 };

    const { known } = bookmarkState.getState();
    const kept = state.widgets.items.filter(({ id }) => id in known);
    const next = Object.fromEntries(kept.map(({ id }) => [id, known[id]!]));

    for (const id of ids) {
      const links = readQuicklinks(id);

      const matched = matchBookmarks({
        links,
        bookmarks,
        known: known[id] ?? {},
        restore: only !== undefined,
        create: (bookmark, order) => BookmarkService.toLink(bookmark, order),
      });

      if (matched.links !== links) {
        writeQuicklinks(matched.links, id);
      }

      next[id] = matched.known;
      total.imported += matched.imported;
      total.updated += matched.updated;
      total.removed += matched.removed;
    }

    if (!same(known, next)) {
      bookmarkState.setState({ known: next });
    }

    await flushStorage();
    return total;
  });
}

export function startBookmarkSync() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopListening: (() => void) | undefined;

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), SETTLE);
  };

  function listen() {
    const { onCreated, onChanged, onRemoved } = browser.bookmarks;
    const events = [onCreated, onChanged, onRemoved];

    events.forEach((event) => event.addListener(schedule));

    stopListening = () => events.forEach((event) => event.removeListener(schedule));
  }

  async function run() {
    if (!syncingIds(settingsStore.getState()).length) {
      return;
    }

    if (!(await BookmarkService.checkPermissions())) {
      return;
    }

    if (!stopListening) {
      listen();
    }

    try {
      await syncBookmarks();
    } catch (error) {
      console.error('Could not sync bookmarks:', error);
    }
  }

  const unsubscribe = settingsStore.subscribe((state, previous) => {
    if (state.widgets === previous.widgets && state.quicklinks === previous.quicklinks) {
      return;
    }

    const before = syncingIds(previous);

    if (syncingIds(state).some((id) => !before.includes(id))) {
      schedule();
    }
  });

  const granted = browser?.permissions?.onAdded;

  granted?.addListener(schedule);
  void run();

  return () => {
    granted?.removeListener(schedule);
    clearTimeout(timer);
    stopListening?.();
    unsubscribe();
  };
}

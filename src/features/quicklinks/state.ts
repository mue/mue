import { createPersistedStore } from '@/lib/storage/persisted';

import type { KnownBookmarks } from '@/features/quicklinks/api/browser/match-bookmarks';

export type FoundIcon = { url: string | null; checked: number };

export const iconState = createPersistedStore('state:icons', {
  found: {} as Record<string, FoundIcon>,
});

export const bookmarkState = createPersistedStore('state:bookmarks', {
  known: {} as Record<string, KnownBookmarks>,
});

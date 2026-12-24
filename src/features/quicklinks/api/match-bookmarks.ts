import type { QuickLink } from '@/features/quicklinks/api/types';

export type Bookmark = { id: string; title: string; url: string };
export type KnownBookmark = { key: string; name: string; url: string; added: boolean };
export type KnownBookmarks = Record<string, KnownBookmark>;

type Given = {
  links: QuickLink[];
  bookmarks: Bookmark[];
  known: KnownBookmarks;
  restore: boolean;
  create: (bookmark: Bookmark, order: number) => QuickLink & { key: string };
};

const nameOf = ({ title, url }: Bookmark) => title || url;

const isUnedited = (link: QuickLink, { name, url }: KnownBookmark) => {
  return link.name === name && link.url === url;
};

export function matchBookmarks({ links, bookmarks, known, restore, create }: Given) {
  const next: KnownBookmarks = {};

  let result = links;
  let imported = 0;
  let updated = 0;

  for (const bookmark of bookmarks) {
    const before = known[bookmark.id];
    const name = nameOf(bookmark);
    const { url } = bookmark;
    const linked = before && result.find(({ key }) => key === before.key);

    if (linked) {
      const changed = {
        ...linked,
        name: linked.name === before.name ? name : linked.name,
        url: linked.url === before.url ? url : linked.url,
      };

      if (changed.name !== linked.name || changed.url !== linked.url) {
        result = result.map((link) => {
          return link === linked ? { ...changed, updatedAt: Date.now() } : link;
        });

        updated++;
      }

      next[bookmark.id] = { ...before, name, url };
      continue;
    }

    if (before && !restore) {
      next[bookmark.id] = before;
      continue;
    }

    const existing = result.find((link) => link.key && link.url === url);

    if (existing) {
      const added = existing.bookmarkId === bookmark.id;

      next[bookmark.id] = { key: existing.key!, name, url, added };
      continue;
    }

    const link = create(bookmark, result.length);

    result = [...result, link];
    next[bookmark.id] = { key: link.key, name, url, added: true };
    imported++;
  }

  const inUse = new Set(Object.values(next).map(({ key }) => key));

  const removed = Object.entries(known)
    .filter(([id, { key, added }]) => added && !(id in next) && !inUse.has(key))
    .flatMap(([, entry]) => {
      return result.filter((link) => link.key === entry.key && isUnedited(link, entry));
    });

  if (removed.length) {
    result = result.filter((link) => !removed.includes(link));
  }

  return { links: result, known: next, imported, updated, removed: removed.length };
}

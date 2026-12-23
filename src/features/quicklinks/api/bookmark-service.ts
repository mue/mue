import { browser, type Browser } from 'wxt/browser';

import { getSetting, setSetting } from '@/lib/settings';

import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/quicklinks-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';

type BookmarkNode = Browser.bookmarks.BookmarkTreeNode;
type Bookmark = { id: string; title: string; url: string; dateAdded?: number };

const PERMISSION: Browser.permissions.Permissions = { permissions: ['bookmarks'] };

export class BookmarkService {
  static async checkPermissions() {
    try {
      return (await browser?.permissions?.contains(PERMISSION)) ?? false;
    } catch (e) {
      console.error('Error checking bookmark permissions:', e);
      return false;
    }
  }

  static async requestPermissions() {
    try {
      return (await browser?.permissions?.request(PERMISSION)) ?? false;
    } catch (e) {
      console.error('Error requesting bookmark permissions:', e);
      return false;
    }
  }

  private static async requirePermission() {
    if (!(await this.checkPermissions())) {
      throw new Error('Bookmark permission not granted');
    }
  }

  static async getBookmarks(folderId: string | null = null): Promise<Bookmark[] | null> {
    await this.requirePermission();

    try {
      const [root] = await browser.bookmarks.getTree();

      if (!root) {
        return [];
      }

      if (folderId) {
        return this.findFolder(root, folderId);
      }

      return root.children?.[0] ? this.flattenBookmarks(root.children[0]) : [];
    } catch (e) {
      console.error('Error fetching bookmarks:', e);
      return [];
    }
  }

  static flattenBookmarks(node: BookmarkNode, results: Bookmark[] = []) {
    if (node.url) {
      results.push({ id: node.id, title: node.title, url: node.url, dateAdded: node.dateAdded });
    }

    for (const child of node.children ?? []) {
      this.flattenBookmarks(child, results);
    }

    return results;
  }

  static findFolder(node: BookmarkNode, folderId: string): Bookmark[] | null {
    if (node.id === folderId) {
      return this.flattenBookmarks(node);
    }

    for (const child of node.children ?? []) {
      const found = this.findFolder(child, folderId);

      if (found) {
        return found;
      }
    }

    return null;
  }

  private static toLink(bookmark: Bookmark, order: number, key: string): QuickLink {
    const now = Date.now();

    return {
      name: bookmark.title || bookmark.url,
      url: bookmark.url,
      icon: '',
      iconType: 'auto',
      iconData: null,
      iconFallbacks: [],
      groupId: null,
      order,
      bookmarkId: bookmark.id,
      bookmarkSource: this.detectBrowser(),
      lastSynced: now,
      syncEnabled: true,
      customColor: null,
      hideLabel: false,
      key,
      createdAt: now,
      updatedAt: now,
      accessCount: 0,
      lastAccessed: null,
    };
  }

  private static key(suffix = '') {
    return `${Date.now()}_${Math.random().toString(36).substring(2)}${suffix}`;
  }

  private static markSynced(scope: string | null = null) {
    setSetting('quicklinks.bookmarkSync.lastSync', Date.now(), scope);
  }

  static async importBookmarks(selected: Bookmark[] | null = null) {
    await this.requirePermission();

    const bookmarks = selected || (await this.getBookmarks()) || [];
    const current = readQuicklinks();
    const added = bookmarks
      .filter((bookmark) => !current.some((link) => link.bookmarkId === bookmark.id))
      .map((bookmark) => this.toLink(bookmark, current.length, this.key()));

    writeQuicklinks([...current, ...added]);
    this.markSynced();
    return added.length;
  }

  static async syncBookmarks(scope: string | null = null) {
    const config = getSetting('quicklinks.bookmarkSync', scope);

    if (!config.enabled) {
      return { imported: 0, updated: 0, removed: 0 };
    }

    await this.requirePermission();

    const bookmarks = (await this.getBookmarks(config.folderId)) ?? [];
    const byId = new Map(bookmarks.map((bookmark) => [bookmark.id, bookmark]));
    let updated = 0;
    let removed = 0;

    const kept = readQuicklinks(scope).flatMap((link) => {
      if (!link.bookmarkId || !link.syncEnabled) {
        return [link];
      }

      const bookmark = byId.get(link.bookmarkId);

      if (bookmark) {
        updated++;
        const now = Date.now();

        return [
          {
            ...link,
            name: bookmark.title || bookmark.url,
            url: bookmark.url,
            lastSynced: now,
            updatedAt: now,
          },
        ];
      }

      if (config.direction === 'two_way') {
        removed++;
        return [];
      }

      return [link];
    });

    const linked = new Set(kept.map((link) => link.bookmarkId));
    const added = bookmarks
      .filter((bookmark) => !linked.has(bookmark.id))
      .map((bookmark, index) =>
        this.toLink(bookmark, kept.length + index, this.key(`_${index + 1}`)),
      );

    writeQuicklinks([...kept, ...added], scope);
    this.markSynced(scope);
    return { imported: added.length, updated, removed };
  }

  static detectBrowser() {
    const userAgent = navigator.userAgent.toLowerCase();

    if (userAgent.includes('firefox')) {
      return 'firefox';
    }

    if (userAgent.includes('edg')) {
      return 'edge';
    }

    if (userAgent.includes('chrome')) {
      return 'chrome';
    }

    return 'unknown';
  }
}

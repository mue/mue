import { browser, type Browser } from 'wxt/browser';

import type { Bookmark } from '@/features/quicklinks/api/browser/match-bookmarks';
import type { QuickLink } from '@/features/quicklinks/api/types';

type BookmarkNode = Browser.bookmarks.BookmarkTreeNode;

const FIREFOX_TOOLBAR = 'toolbar_____';
const WEBSITE = /^https?:/i;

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

  static async getBookmarks(): Promise<Bookmark[]> {
    await this.requirePermission();

    const [root] = await browser.bookmarks.getTree();
    const folders = root?.children ?? [];
    const bar = folders.find(({ id }) => id === FIREFOX_TOOLBAR) ?? folders[0];

    if (!bar) {
      throw new Error('No bookmarks bar found');
    }

    return this.flattenBookmarks(bar);
  }

  static flattenBookmarks(node: BookmarkNode, results: Bookmark[] = []) {
    if (node.url && WEBSITE.test(node.url)) {
      results.push({ id: node.id, title: node.title, url: node.url });
    }

    for (const child of node.children ?? []) {
      this.flattenBookmarks(child, results);
    }

    return results;
  }

  static toLink(bookmark: Bookmark, order: number): QuickLink & { key: string } {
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
      key: this.key(),
      createdAt: now,
      updatedAt: now,
      accessCount: 0,
      lastAccessed: null,
    };
  }

  private static key() {
    return `${Date.now()}_${Math.random().toString(36).substring(2)}`;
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

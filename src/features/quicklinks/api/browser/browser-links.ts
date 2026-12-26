import { queryOptions } from '@tanstack/react-query';
import { browser, type Browser } from 'wxt/browser';

import { getSetting } from '@/lib/settings';

import type { QuickLinkGroup } from '@/features/quicklinks/api/links/groups-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';

export type LinkSource = 'links' | 'bookmarks' | 'top_sites';
type BrowserSource = Exclude<LinkSource, 'links'>;
type Node = Browser.bookmarks.BookmarkTreeNode;

export type BrowserLinks = { allowed: boolean; links: QuickLink[]; groups: QuickLinkGroup[] };

const FIREFOX_TOOLBAR = 'toolbar_____';
const WEBSITE = /^https?:/i;
const MOST_BOOKMARKS = 60;
const MOST_SITES = 12;

const PERMISSIONS = { bookmarks: 'bookmarks', top_sites: 'topSites' } as const;

const permissionFor = (source: BrowserSource): Browser.permissions.Permissions => {
  return { permissions: [PERMISSIONS[source]] };
};

export const canAskBrowser = () => {
  return Boolean(browser?.permissions?.request) && import.meta.env.BROWSER !== 'safari';
};

export async function allowSource(source: BrowserSource) {
  try {
    return await browser.permissions.request(permissionFor(source));
  } catch (error) {
    console.error('Could not ask for permission:', error);
    return false;
  }
}

const toLink = (node: Node, groupId: string | null): QuickLink => ({
  key: node.id,
  name: node.title || node.url!,
  url: node.url!,
  iconType: 'auto',
  groupId,
});

const websitesIn = (node: Node): Node[] => {
  return (node.children ?? []).flatMap((child) => {
    if (child.url) {
      return WEBSITE.test(child.url) ? [child] : [];
    }

    return websitesIn(child);
  });
};

const foldersIn = (node: Node): Node[] => {
  return (node.children ?? [])
    .filter(({ url }) => !url)
    .flatMap((folder) => [folder, ...foldersIn(folder)]);
};

export function linksInFolder(root: Node, title: string) {
  const top = root.children ?? [];
  const bar = top.find(({ id }) => id === FIREFOX_TOOLBAR) ?? top[0];
  const folder = (title && foldersIn(root).find((node) => node.title === title)) || bar;

  if (!folder) {
    return { links: [], groups: [] };
  }

  const inside = (folder.children ?? []).filter(({ url }) => !url);
  const direct = { ...folder, children: folder.children?.filter(({ url }) => url) };

  const links = [
    ...websitesIn(direct).map((node) => toLink(node, null)),
    ...inside.flatMap((group) => websitesIn(group).map((node) => toLink(node, group.id))),
  ];

  return {
    links: links.slice(0, MOST_BOOKMARKS),
    groups: inside.map(({ id, title: name }) => ({ id, name })),
  };
}

const isAllowed = async (source: BrowserSource) => {
  return canAskBrowser() && (await browser.permissions.contains(permissionFor(source)));
};

async function loadLinks(source: BrowserSource, folder: string): Promise<BrowserLinks> {
  if (!(await isAllowed(source))) {
    return { allowed: false, links: [], groups: [] };
  }

  if (source === 'bookmarks') {
    const [root] = await browser.bookmarks.getTree();

    return { allowed: true, ...linksInFolder(root!, folder) };
  }

  const sites = await browser.topSites.get();

  const links = sites
    .filter(({ url }) => WEBSITE.test(url))
    .slice(0, MOST_SITES)
    .map(({ url, title }) => ({ key: url, name: title || url, url, iconType: 'letter' }));

  return { allowed: true, links, groups: [] };
}

export const browserLinksQuery = (source: LinkSource, folder: string) => {
  return queryOptions({
    queryKey: ['browser-links', source, folder],
    queryFn: () => loadLinks(source as BrowserSource, folder),
    enabled: source !== 'links',
    staleTime: 0,
  });
};

export async function bookmarkFolders() {
  if (!(await isAllowed('bookmarks'))) {
    return [];
  }

  const [root] = await browser.bookmarks.getTree();
  const names = foldersIn(root!).flatMap(({ title }) => title || []);

  return [...new Set(names)];
}

export const sourceOf = (id: string | null): LinkSource => {
  return canAskBrowser() ? getSetting('quicklinks.source', id) : 'links';
};

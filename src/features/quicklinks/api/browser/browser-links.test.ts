import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';

import {
  browserLinksQuery,
  linksInFolder,
  type LinkSource,
} from '@/features/quicklinks/api/browser/browser-links';

const page = (id: string) => ({ id, title: id, url: `https://${id}.test` });
const folder = (id: string, ...children: object[]) => ({ id, title: id, children });

const tree = folder(
  'root',
  folder(
    'Bar',
    page('a'),
    { id: 'code', title: 'Code', url: 'javascript:alert(1)' },
    folder('Work', page('b'), folder('Deep', page('c'))),
  ),
  folder('Other', folder('Recipes', page('d'))),
) as unknown as Parameters<typeof linksInFolder>[0];

const names = (title: string) => linksInFolder(tree, title).links.map(({ name }) => name);

describe('links from a bookmarks folder', () => {
  it('shows the bar until a folder is chosen, without scripts', () => {
    expect(names('')).toEqual(['a', 'b', 'c']);
  });

  it('finds a folder by name anywhere, and shows the bar when it is gone', () => {
    expect(names('Recipes')).toEqual(['d']);
    expect(names('Work')).toEqual(['b', 'c']);
    expect(names('Deleted')).toEqual(['a', 'b', 'c']);
  });

  it('makes the folders inside it groups', () => {
    const { links, groups } = linksInFolder(tree, '');

    expect(groups).toEqual([{ id: 'Work', name: 'Work' }]);
    expect(links.map(({ groupId }) => groupId)).toEqual([null, 'Work', 'Work']);
  });
});

describe('asking the browser', () => {
  let allowed = false;
  const get = vi.fn(async () => [page('e'), { title: 'Local', url: 'file:///x' }]);

  const load = (source: LinkSource) => new QueryClient().fetchQuery(browserLinksQuery(source, ''));

  beforeEach(() => {
    Object.assign(browser, {
      permissions: { contains: async () => allowed, request: async () => allowed },
      topSites: { get },
    });
  });

  it('reads nothing without permission', async () => {
    allowed = false;
    expect(await load('top_sites')).toMatchObject({ allowed: false, links: [] });
    expect(get).not.toHaveBeenCalled();
  });

  it('never looks up icons for most visited sites', async () => {
    allowed = true;
    const { links } = await load('top_sites');

    expect(links).toHaveLength(1);
    expect(links.every(({ iconType }) => iconType === 'letter')).toBe(true);
  });
});

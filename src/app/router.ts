import { useHashLocation } from 'wouter/use-hash-location';

import { TAB_TYPES } from '@/features/main-modal/tab-config';

export type DeepLink = {
  tab: string;
  section: string | null;
  subSection: string | null;
  itemId: string | null;
  category?: string | null;
  collection?: string | null;
  fromCollection?: boolean;
  page?: string;
} | null;

const MARKETPLACE_PAGES = ['author', 'authors', 'create'];
const PACK_CATEGORIES = ['all', 'photo_packs', 'quote_packs', 'preset_settings'];
const CATEGORY_ALIASES: Record<string, string> = {
  photos: 'photo_packs',
  quotes: 'quote_packs',
  settings: 'preset_settings',
};

const WIDGET_SECTIONS = [
  'greeting',
  'time',
  'quicklinks',
  'quote',
  'date',
  'message',
  'search',
  'weather',
  'notes',
  'todo',
  'countdown',
  'news',
  'refresh',
  'maximise',
  'settingsButton',
];

const SETTINGS_SECTIONS = ['widgets', 'background', 'appearance', 'general', 'stats', 'about'];

const MOVED_SECTIONS: Record<string, string> = {
  order: 'widgets',
  navbar: 'widgets',
  advanced: 'general',
  language: 'general/language',
  experimental: 'general/experimental',
  changelog: 'about/changelog',
  ...Object.fromEntries(WIDGET_SECTIONS.map((widget) => [widget, `widgets/${widget}`])),
};

const TABS: string[] = Object.values(TAB_TYPES);

export function parseLocation(pathname: string): DeepLink {
  const [root, section, subSection, collectionItem] = pathname.split('/').filter(Boolean);
  const tab = root === 'marketplace' ? TAB_TYPES.DISCOVER : root;

  if (!tab || !TABS.includes(tab)) {
    return null;
  }

  if (tab === TAB_TYPES.SETTINGS) {
    const [first = '', ...others] = pathname.split('/').filter(Boolean).slice(1);
    const moved = MOVED_SECTIONS[first] ?? first;
    const [name, ...rest] = [...moved.split('/'), ...others];

    if (name && !SETTINGS_SECTIONS.includes(name)) {
      return { tab, section: 'widgets', subSection: null, itemId: null };
    }

    return { tab, section: name || null, subSection: rest.join('/') || null, itemId: null };
  }

  const link: NonNullable<DeepLink> = {
    tab,
    section: section || null,
    subSection: subSection || null,
    itemId: null,
  };

  if (tab !== 'discover') {
    return link;
  }

  if (section === 'collection') {
    return {
      ...link,
      category: 'collections',
      collection: subSection,
      fromCollection: Boolean(collectionItem),
      itemId: collectionItem || null,
    };
  }

  if (section === 'item') {
    return { ...link, category: 'all', itemId: subSection || null };
  }

  if (section && MARKETPLACE_PAGES.includes(section)) {
    return { ...link, category: 'all', page: subSection ? `${section}/${subSection}` : section };
  }

  const category = section ? (CATEGORY_ALIASES[section] ?? section) : null;
  const itemId = category && PACK_CATEGORIES.includes(category) && subSection ? subSection : null;

  return { ...link, section: category, category, itemId };
}

export function discoverPath(href: string, category = 'all', collection?: string | null) {
  const { pathname, searchParams } = new URL(href, 'https://muetab.com');
  const [root, kind, id] = pathname.split('/').filter(Boolean);

  if (root !== 'marketplace') {
    return null;
  }

  if (!kind) {
    const type = searchParams.get('type') || category;

    return `/discover/${CATEGORY_ALIASES[type] ?? type}`;
  }

  if (kind === 'collections') {
    return '/discover/collections';
  }

  if (kind === 'collection' && id) {
    return `/discover/collection/${id}`;
  }

  if ((kind === 'packs' || kind === 'presets') && id) {
    if (collection) {
      return `/discover/collection/${collection}/${id}`;
    }

    const section = PACK_CATEGORIES.includes(category) && category !== 'all' ? category : 'item';

    return `/discover/${section}/${id}`;
  }

  if (MARKETPLACE_PAGES.includes(kind)) {
    return `/discover/${id ? `${kind}/${id}` : kind}`;
  }

  return null;
}

export function parentPath(link: DeepLink) {
  if (link?.tab === TAB_TYPES.SETTINGS && link.subSection) {
    return ['/settings', link.section, ...link.subSection.split('/').slice(0, -1)].join('/');
  }

  if (link?.tab !== TAB_TYPES.DISCOVER || !(link.itemId || link.collection || link.page)) {
    return null;
  }

  return link.fromCollection
    ? `/discover/collection/${link.collection}`
    : `/discover/${link.category ?? 'all'}`;
}

export function useDeepLink() {
  const [pathname] = useHashLocation();

  return parseLocation(pathname);
}

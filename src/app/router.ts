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
} | null;

const TABS: string[] = Object.values(TAB_TYPES);

export function parseLocation(pathname: string): DeepLink {
  const [root, section, subSection, collectionItem] = pathname.split('/').filter(Boolean);
  const tab = root === 'marketplace' ? TAB_TYPES.DISCOVER : root;
  if (!tab || !TABS.includes(tab)) return null;

  const link: NonNullable<DeepLink> = {
    tab,
    section: section || null,
    subSection: subSection || null,
    itemId: null,
  };

  if (tab !== 'discover') return link;

  if (section === 'collection') {
    return {
      ...link,
      category: 'collections',
      collection: subSection,
      fromCollection: Boolean(collectionItem),
      itemId: collectionItem || null,
    };
  }

  if (section === 'item') return { ...link, category: 'all', itemId: subSection || null };

  return { ...link, category: section || null };
}

export function useDeepLink() {
  const [pathname] = useHashLocation();
  return parseLocation(pathname);
}

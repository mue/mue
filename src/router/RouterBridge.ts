import { useLocation, useNavigate, useParams } from 'react-router';

export type DeepLink = {
  tab: string;
  section: string | null;
  subSection: string | null;
  itemId: string | null;
  category?: string | null;
  collection?: string | null;
  fromCollection?: boolean;
} | null;

export function parseLocation(pathname: string): DeepLink {
  const [tab, section, subSection, collectionItem] = pathname.split('/').filter(Boolean);
  if (!tab) return null;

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

export function useRouterBridge() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();

  return { deepLinkData: parseLocation(location.pathname), navigate, location, params };
}

export function useRouterNavigation() {
  const navigate = useNavigate();
  return { navigate: (hash: string) => navigate(hash.startsWith('#') ? hash.slice(1) : hash) };
}

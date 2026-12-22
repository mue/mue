import { TAB_TYPES, type TabType } from 'components/Elements/MainModal/constants/tabConfig';

export type DeepLinkResult = {
  tab: TabType;
  section?: string | null;
  subSection?: string | null;
  itemId?: string | null;
  category?: string;
  collection?: string | null;
  fromCollection?: boolean;
};

type LinkOptions = Omit<DeepLinkResult, 'tab'>;

const CATEGORIES = ['preset_settings', 'photo_packs', 'quote_packs', 'all'];
const TABS: string[] = Object.values(TAB_TYPES);

export const parseDeepLink = (hash = window.location.hash): DeepLinkResult | null => {
  if (!hash || hash === '#') return null;

  const [first, section, subSection, itemId] = hash.slice(1).split('/');
  const tab = first === 'marketplace' ? 'discover' : first;
  if (!tab || !TABS.includes(tab)) return null;

  const result: DeepLinkResult = { tab: tab as TabType, section, subSection, itemId };

  if (result.tab === 'settings') {
    if (result.subSection && !result.itemId) result.itemId = null;
    else if (!result.subSection) result.subSection = null;
  }

  if (result.tab === 'discover') {
    if (result.section === 'collection') {
      result.collection = result.subSection;
      if (result.itemId) result.fromCollection = true;
      else result.itemId = null;
    } else if (result.section && CATEGORIES.includes(result.section)) {
      result.category = result.section;
      if (result.subSection) {
        result.itemId = result.subSection;
        result.subSection = null;
      }
    } else if (result.section && !result.subSection) {
      result.itemId = result.section;
      result.section = null;
    }
  }

  return result;
};

export const createDeepLink = (tab: string, options: LinkOptions = {}) => {
  const { collection, itemId, category, fromCollection, section, subSection } = options;

  if (tab === 'discover') {
    if (collection && itemId && fromCollection) return `#${tab}/collection/${collection}/${itemId}`;
    if (collection) return `#${tab}/collection/${collection}`;
    if (itemId && category) return `#${tab}/${category}/${itemId}`;
    if (itemId) return `#${tab}/${itemId}`;
    if (category) return `#${tab}/${category}`;
    return `#${tab}`;
  }

  if (!section) return `#${tab}`;
  return subSection ? `#${tab}/${section}/${subSection}` : `#${tab}/${section}`;
};

export const updateHash = (hash: string, pushToHistory = true) => {
  if (pushToHistory) window.history.pushState(null, '', hash);
  else window.history.replaceState(null, '', hash);
};

export const onHashChange = (callback: (link: DeepLinkResult) => void) => {
  const handler = () => {
    const link = parseDeepLink();
    if (link) callback(link);
  };
  window.addEventListener('hashchange', handler);
  return () => window.removeEventListener('hashchange', handler);
};

export const shouldAutoOpenModal = () => parseDeepLink() !== null;

export const resolveItemNameToId = async (category: string, name: string, apiUrl: string) => {
  try {
    const response = await fetch(`${apiUrl}/v2/marketplace/item/${category}/${name}`);
    const data = await response.json();
    return (data?.data?.id as string | undefined) || null;
  } catch (error) {
    console.error('Failed to resolve item name to ID:', error);
    return null;
  }
};

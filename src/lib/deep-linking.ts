import { TAB_TYPES, type TabType } from '@/features/main-modal/tab-config';

type DeepLinkResult = {
  tab: TabType;
  section?: string | null;
  subSection?: string | null;
  itemId?: string | null;
  category?: string;
  collection?: string | null;
  fromCollection?: boolean;
};

const CATEGORIES = ['preset_settings', 'photo_packs', 'quote_packs', 'widgets', 'all'];
const TABS: string[] = Object.values(TAB_TYPES);

export const parseDeepLink = (hash = window.location.hash): DeepLinkResult | null => {
  if (!hash || hash === '#') {
    return null;
  }

  const [first, section, subSection, itemId] = hash.slice(1).split('/');
  const tab = first === 'marketplace' ? 'discover' : first;

  if (!tab || !TABS.includes(tab)) {
    return null;
  }

  const result: DeepLinkResult = { tab: tab as TabType, section, subSection, itemId };

  if (result.tab === 'settings') {
    if (result.subSection && !result.itemId) {
      result.itemId = null;
    } else if (!result.subSection) {
      result.subSection = null;
    }
  }

  if (result.tab === 'discover') {
    if (result.section === 'collection') {
      result.collection = result.subSection;

      if (result.itemId) {
        result.fromCollection = true;
      } else {
        result.itemId = null;
      }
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

export const shouldAutoOpenModal = () => parseDeepLink() !== null;

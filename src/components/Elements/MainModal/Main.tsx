import {
  Suspense,
  lazy,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { useNavigate } from 'react-router';
import { useT } from 'contexts';
import { useRouterBridge } from '../../../router/RouterBridge';
import { ModalLoader } from './components/ModalLoader';
import { ModalTopBar } from './components/ModalTopBar';
import { TAB_TYPES } from './constants/tabConfig';

import './scss/index.scss';

export type DeepLink = {
  tab?: string;
  section?: string | null;
  subSection?: string | null;
  category?: string;
  itemId?: string | null;
  collection?: string;
  fromCollection?: boolean;
} | null;

type Trigger = { type: string; data: unknown; timestamp: number } | null;
type HistoryEntry = { section: string; sectionName: string; subSection: string | null };
type ProductView = Parameters<typeof ModalTopBar>[0]['productView'];
type IframeCrumb = Parameters<typeof ModalTopBar>[0]['iframeBreadcrumbs'][number];

const Settings = lazy(() => import('../../../features/misc/views/Settings'));
const Library = lazy(() => import('../../../features/misc/views/Library'));
const Discover = lazy(() => import('../../../features/misc/views/Discover'));

const views: Record<string, ComponentType<Record<string, unknown>>> = {
  [TAB_TYPES.SETTINGS]: Settings as unknown as ComponentType<Record<string, unknown>>,
  [TAB_TYPES.LIBRARY]: Library as unknown as ComponentType<Record<string, unknown>>,
  [TAB_TYPES.DISCOVER]: Discover as unknown as ComponentType<Record<string, unknown>>,
};

function MainModal({
  modalClose,
  deepLinkData,
}: {
  modalClose: () => void;
  deepLinkData?: DeepLink;
}) {
  const t = useT();
  const navigate = useNavigate();
  const { deepLinkData: routerDeepLink } = useRouterBridge() as { deepLinkData: DeepLink };
  const linkKey = JSON.stringify(routerDeepLink || deepLinkData || null);
  const link = useMemo(() => JSON.parse(linkKey) as DeepLink, [linkKey]);

  const [lastTab, setLastTab] = useState(link?.tab || TAB_TYPES.SETTINGS);
  if (link?.tab && link.tab !== lastTab) setLastTab(link.tab);
  const currentTab = link?.tab || lastTab;

  const [currentSection, setCurrentSection] = useState('');
  const [currentSectionName, setCurrentSectionName] = useState('');
  const [currentSubSection, setCurrentSubSection] = useState<string | null>(
    link?.subSection || null,
  );
  const [productView, setProductView] = useState<ProductView>(null);
  const [resetDiscoverToAll, setResetDiscoverToAll] = useState(false);
  const [navigationTrigger, setNavigationTrigger] = useState<Trigger>(null);
  const [iframeBreadcrumbs, setIframeBreadcrumbs] = useState<IframeCrumb[]>([]);

  const history = useRef<HistoryEntry[]>([]);
  const historyIndex = useRef(-1);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  const updateNavButtons = () => {
    setCanGoBack(historyIndex.current > 0);
    setCanGoForward(historyIndex.current < history.current.length - 1);
  };

  const trigger = (type: string, data: unknown) =>
    setNavigationTrigger({ type, data, timestamp: Date.now() });

  const pushHistory = (entry: HistoryEntry) => {
    const current = history.current[historyIndex.current];
    if (
      current &&
      current.sectionName === entry.sectionName &&
      current.subSection === entry.subSection
    ) {
      return;
    }
    history.current = history.current.slice(0, historyIndex.current + 1).concat(entry);
    historyIndex.current = history.current.length - 1;
    updateNavButtons();
  };

  useEffect(() => {
    setProductView(null);
  }, [currentTab]);

  useEffect(() => {
    if (
      link?.tab === TAB_TYPES.SETTINGS &&
      link.section &&
      link.subSection &&
      historyIndex.current >= 0
    ) {
      history.current[historyIndex.current] = {
        ...history.current[historyIndex.current]!,
        subSection: link.subSection,
      };
    }
  }, [link]);

  useEffect(() => {
    return () => {
      if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
    };
  }, []);

  useEffect(() => {
    if (!link) return;

    if (link.tab === TAB_TYPES.SETTINGS && link.section) {
      trigger('settings-section', link.section);
      setCurrentSubSection(link.subSection || null);
      return;
    }

    const product = { id: link.itemId, type: link.category };
    if (link.itemId && link.collection && link.fromCollection) {
      trigger('collection', link.collection);
      setTimeout(() => trigger('product', product), 100);
    } else if (link.itemId) {
      trigger('product', product);
    } else if (link.collection) {
      trigger('collection', link.collection);
    } else {
      setProductView(null);
      trigger('main', { clearCollection: true });
    }
  }, [link, currentTab]);

  const changeTab = (tab: string) => {
    history.current = [];
    historyIndex.current = -1;
    updateNavButtons();
    if (tab === TAB_TYPES.DISCOVER) {
      const section = link?.category || link?.section || 'all';
      navigate(`/${tab}/${section}${link?.itemId ? `/${link.itemId}` : ''}`);
    } else if (tab === TAB_TYPES.LIBRARY) {
      navigate(`/${tab}/added`);
    } else {
      navigate(`/${tab}`);
    }
  };

  const changeSection = (section: string, sectionName: string) => {
    const sameSection = currentSectionName === '' || currentSectionName === sectionName;
    setCurrentSection(section);
    setCurrentSectionName(sectionName);
    if (!sameSection) setCurrentSubSection(null);
    pushHistory({ section, sectionName, subSection: sameSection ? currentSubSection : null });

    if (currentTab === TAB_TYPES.DISCOVER) {
      if (link?.itemId) return;
      const sectionKeys: Record<string, string> = {
        [t('modals.main.marketplace.all')]: 'all',
        [t('modals.main.marketplace.photo_packs')]: 'photo_packs',
        [t('modals.main.marketplace.quote_packs')]: 'quote_packs',
        [t('modals.main.marketplace.preset_settings')]: 'preset_settings',
        [t('modals.main.marketplace.collections')]: 'collections',
      };
      const key = sectionKeys[section];
      if (key) navigate(`/${currentTab}/${key}`);
    } else if (currentTab === TAB_TYPES.SETTINGS && sectionName) {
      const path =
        currentSubSection && sameSection
          ? `/${currentTab}/${sectionName}/${currentSubSection}`
          : `/${currentTab}/${sectionName}`;
      navigate(path, { replace: true });
    }
  };

  const changeSubSection = (subSection: string | null, sectionName?: string) => {
    setCurrentSubSection(subSection);
    pushHistory({
      section: currentSection,
      sectionName: sectionName || currentSectionName,
      subSection,
    });
    if (currentTab === TAB_TYPES.SETTINGS && sectionName) {
      navigate(
        subSection
          ? `/${currentTab}/${sectionName}/${subSection}`
          : `/${currentTab}/${sectionName}`,
      );
    }
  };

  const resetToAll = () => {
    setResetDiscoverToAll(true);
    setTimeout(() => setResetDiscoverToAll(false), 100);
  };

  const restore = (entry: HistoryEntry) => {
    setCurrentSubSection(entry.subSection);
    if (entry.sectionName !== currentSectionName) {
      setCurrentSection(entry.section);
      setCurrentSectionName(entry.sectionName);
      trigger('settings-section', entry.sectionName);
    }
    if (currentTab === TAB_TYPES.SETTINGS) {
      const hash = entry.subSection
        ? `#${currentTab}/${entry.sectionName}/${entry.subSection}`
        : `#${currentTab}/${entry.sectionName}`;
      window.history.replaceState(null, '', hash);
    }
  };

  const step = (by: number) => {
    const next = historyIndex.current + by;
    if (next < 0 || next >= history.current.length) return;
    historyIndex.current = next;
    updateNavButtons();
    restore(history.current[next]!);
  };

  const View = views[currentTab] ?? views[TAB_TYPES.SETTINGS]!;

  return (
    <div className="frame">
      <ModalTopBar
        currentTab={currentTab}
        currentSection={currentSection}
        currentSectionName={currentSectionName}
        currentSubSection={currentSubSection}
        productView={productView}
        iframeBreadcrumbs={iframeBreadcrumbs}
        onTabChange={changeTab}
        onSubSectionChange={changeSubSection}
        onClose={modalClose}
        onBack={() => step(-1)}
        onForward={() => step(1)}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Suspense fallback={<ModalLoader currentTab={currentTab} />}>
          <View
            key={currentTab}
            changeTab={changeTab}
            deepLinkData={link}
            currentTab={currentTab}
            onSectionChange={changeSection}
            onSubSectionChange={changeSubSection}
            currentSubSection={currentSubSection}
            onProductView={setProductView}
            onBreadcrumbsChange={setIframeBreadcrumbs}
            resetToAll={resetDiscoverToAll}
            onResetToAll={resetToAll}
            navigationTrigger={navigationTrigger}
          />
        </Suspense>
      </div>
    </div>
  );
}

export default memo(MainModal);

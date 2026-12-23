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
import { navigate } from 'wouter/use-hash-location';
import { useT } from '@/lib/i18n';
import { useDeepLink, type DeepLink } from '@/app/router';
import { ModalLoader } from '@/features/main-modal/components/modal-loader';
import { ModalTopBar } from '@/features/main-modal/components/modal-top-bar';
import { TAB_TYPES } from '@/features/main-modal/tab-config';

type Trigger = { type: string; data: unknown; id: number } | null;
type HistoryEntry = { section: string; sectionName: string; subSection: string | null };
type ProductView = Parameters<typeof ModalTopBar>[0]['productView'];
type IframeCrumb = Parameters<typeof ModalTopBar>[0]['iframeBreadcrumbs'][number];

const Settings = lazy(() => import('@/features/settings/settings'));
const Library = lazy(() => import('@/features/marketplace/views/library'));
const Discover = lazy(() => import('@/features/marketplace/views/discover'));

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
  const routerDeepLink = useDeepLink();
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
  const [productTab, setProductTab] = useState(currentTab);
  if (productTab !== currentTab) {
    setProductTab(currentTab);
    setProductView(null);
  }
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
    setNavigationTrigger((current) => ({ type, data, id: (current?.id ?? 0) + 1 }));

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

  const followed = `${linkKey}|${currentTab}`;
  const [seenLink, setSeenLink] = useState<string | null>(null);
  if (link && followed !== seenLink) {
    setSeenLink(followed);
    if (link.tab === TAB_TYPES.SETTINGS && link.section) {
      trigger('settings-section', link.section);
      setCurrentSubSection(link.subSection || null);
    } else if (link.itemId && !(link.collection && link.fromCollection)) {
      trigger('product', { id: link.itemId, type: link.category });
    } else if (link.collection) {
      trigger('collection', link.collection);
    } else if (!link.itemId) {
      setProductView(null);
      trigger('main', { clearCollection: true });
    }
  }

  const delayedProduct =
    link &&
    !(link.tab === TAB_TYPES.SETTINGS && link.section) &&
    link.itemId &&
    link.collection &&
    link.fromCollection
      ? link
      : null;
  useEffect(() => {
    if (!delayedProduct) return;
    const timer = setTimeout(
      () => trigger('product', { id: delayedProduct.itemId, type: delayedProduct.category }),
      100,
    );
    return () => clearTimeout(timer);
  }, [delayedProduct, currentTab]);

  const changeTab = (tab: string) => {
    history.current = [];
    historyIndex.current = -1;
    updateNavButtons();
    if (tab === TAB_TYPES.DISCOVER) {
      navigate(`/${tab}/all`);
    } else if (tab === TAB_TYPES.LIBRARY) {
      navigate(`/${tab}/added`);
    } else {
      navigate(`/${tab}`);
    }
  };

  const changeSection = (section: string, sectionName: string, chosen = false) => {
    const sameSection = currentSectionName === '' || currentSectionName === sectionName;
    setCurrentSection(section);
    setCurrentSectionName(sectionName);
    if (!sameSection) setCurrentSubSection(null);
    pushHistory({ section, sectionName, subSection: sameSection ? currentSubSection : null });

    if (currentTab === TAB_TYPES.DISCOVER) {
      const sectionKeys: Record<string, string> = {
        [t('marketplace.categories.all')]: 'all',
        [t('marketplace.categories.photo_packs')]: 'photo_packs',
        [t('marketplace.categories.quote_packs')]: 'quote_packs',
        [t('marketplace.categories.preset_settings')]: 'preset_settings',
        [t('marketplace.categories.collections')]: 'collections',
      };
      const key = sectionKeys[section];
      const leaving = key !== link?.category || link?.itemId || link?.collection || link?.page;
      if (key && (chosen || !link?.category)) {
        navigate(`/${currentTab}/${key}`, { replace: !chosen || !leaving });
      }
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
    const path = `/${currentTab}/${entry.sectionName}`;
    navigate(entry.subSection ? `${path}/${entry.subSection}` : path, { replace: true });
  };

  const step = (by: number) => {
    const next = historyIndex.current + by;
    if (next < 0 || next >= history.current.length) return;
    historyIndex.current = next;
    updateNavButtons();
    restore(history.current[next]!);
  };

  const discovering = currentTab === TAB_TYPES.DISCOVER;
  const View = views[currentTab] ?? views[TAB_TYPES.SETTINGS]!;

  return (
    <div className="flex size-full flex-col overflow-hidden">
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
        onBack={() => (discovering ? window.history.back() : step(-1))}
        onForward={() => (discovering ? window.history.forward() : step(1))}
        canGoBack={discovering || canGoBack}
        canGoForward={discovering || canGoForward}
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

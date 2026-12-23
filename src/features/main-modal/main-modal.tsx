import {
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { navigate } from 'wouter/use-hash-location';

import { lazyPage } from '@/lib/lazy-page';
import { preloadPages } from '@/lib/preload-pages';

import { useDeepLink, type DeepLink } from '@/app/router';
import { ModalLoader } from '@/features/main-modal/components/modal-loader';
import { ModalTopBar } from '@/features/main-modal/components/modal-top-bar';
import { TAB_TYPES } from '@/features/main-modal/tab-config';
import { WidgetsSection } from '@/features/settings/section-pages';
import { isEditorPath } from '@/features/widgets/editor/route';

type HistoryEntry = { section: string; sectionName: string; subSection: string | null };
type IframeCrumb = Parameters<typeof ModalTopBar>[0]['iframeBreadcrumbs'][number];

const Settings = lazyPage(() => import('@/features/settings/settings').then((m) => m.default));
const Library = lazyPage(() =>
  import('@/features/marketplace/views/library').then((m) => m.default),
);
const Discover = lazyPage(() =>
  import('@/features/marketplace/views/discover').then((m) => m.default),
);

export const preloadFirstPage = () => preloadPages([Settings, WidgetsSection]);

const views = {
  [TAB_TYPES.SETTINGS]: Settings,
  [TAB_TYPES.LIBRARY]: Library,
  [TAB_TYPES.DISCOVER]: Discover,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

export default function MainModal({ modalClose }: { modalClose: () => void }) {
  const linkKey = JSON.stringify(useDeepLink());
  const link = useMemo(() => JSON.parse(linkKey) as DeepLink, [linkKey]);

  const [lastTab, setLastTab] = useState(link?.tab || TAB_TYPES.SETTINGS);

  if (link?.tab && link.tab !== lastTab) {
    setLastTab(link.tab);
  }

  const currentTab = link?.tab || lastTab;

  const settledLink = useDeferredValue(link);
  const shownLink = settledLink?.tab === link?.tab ? link : settledLink;
  const shownTab = shownLink?.tab || lastTab;

  useEffect(() => preloadPages([Settings, Library, Discover]), []);

  const [currentSection, setCurrentSection] = useState('');
  const [currentSectionName, setCurrentSectionName] = useState('');

  const currentSubSection = (currentTab === TAB_TYPES.SETTINGS && link?.subSection) || null;

  const [iframeBreadcrumbs, setIframeBreadcrumbs] = useState<IframeCrumb[]>([]);

  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const history = useRef<HistoryEntry[]>([]);
  const historyIndex = useRef(-1);

  const updateNavButtons = () => {
    setCanGoBack(historyIndex.current > 0);
    setCanGoForward(historyIndex.current < history.current.length - 1);
  };

  const settingsPath = (sectionName: string, subSection: string | null) => {
    return `${currentTab}/${sectionName}${subSection ? `/${subSection}` : ''}`;
  };

  const pushHistory = (entry: HistoryEntry) => {
    const current = history.current[historyIndex.current];

    if (current?.sectionName === entry.sectionName && current.subSection === entry.subSection) {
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

  useEffect(
    () => () => {
      if (window.location.hash && !isEditorPath(window.location.hash.slice(1))) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    },
    [],
  );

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
    const subSection = chosen ? null : currentSubSection;

    setCurrentSection(section);
    setCurrentSectionName(sectionName);
    pushHistory({ section, sectionName, subSection });

    if (currentTab === TAB_TYPES.DISCOVER) {
      const leaving =
        sectionName !== link?.category || link?.itemId || link?.collection || link?.page;

      if (sectionName && (chosen || !link?.category)) {
        navigate(`/${currentTab}/${sectionName}`, { replace: !chosen || !leaving });
      }
    } else if (currentTab === TAB_TYPES.SETTINGS && sectionName) {
      navigate(`/${settingsPath(sectionName, subSection)}`, {
        replace: true,
      });
    }
  };

  const changeSubSection = (subSection: string | null, sectionName?: string) => {
    pushHistory({
      section: currentSection,
      sectionName: sectionName || currentSectionName,
      subSection,
    });

    if (currentTab === TAB_TYPES.SETTINGS && sectionName) {
      navigate(`/${settingsPath(sectionName, subSection)}`);
    }
  };

  const restore = (entry: HistoryEntry) => {
    setCurrentSection(entry.section);
    setCurrentSectionName(entry.sectionName);
    navigate(`/${settingsPath(entry.sectionName, entry.subSection)}`, { replace: true });
  };

  const step = (by: number) => {
    const next = historyIndex.current + by;

    if (next < 0 || next >= history.current.length) {
      return;
    }

    historyIndex.current = next;
    updateNavButtons();
    restore(history.current[next]!);
  };

  const discovering = currentTab === TAB_TYPES.DISCOVER;
  const View = views[shownTab] ?? views[TAB_TYPES.SETTINGS]!;

  return (
    <div className="flex size-full flex-col overflow-hidden">
      <ModalTopBar
        currentTab={currentTab}
        currentSection={currentSection}
        currentSectionName={currentSectionName}
        currentSubSection={currentSubSection}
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
            key={shownTab}
            changeTab={changeTab}
            deepLinkData={shownLink}
            currentTab={shownTab}
            onSectionChange={changeSection}
            onSubSectionChange={changeSubSection}
            currentSubSection={(shownTab === TAB_TYPES.SETTINGS && shownLink?.subSection) || null}
            onBreadcrumbsChange={setIframeBreadcrumbs}
          />
        </Suspense>
      </div>
    </div>
  );
}

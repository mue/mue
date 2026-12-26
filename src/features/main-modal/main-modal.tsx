import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { ArrowLeftIcon, XIcon } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { navigate } from 'wouter/use-hash-location';

import { pageScroll } from '@/components/classes';
import { HeaderSlot, TabsSlot } from '@/components/settings/header';
import { useT } from '@/lib/i18n';
import { lazyPage } from '@/lib/loading/lazy-page';
import { preloadPages } from '@/lib/loading/preload-pages';
import { isReloading } from '@/lib/loading/reload-after-update';

import { parentPath, useDeepLink, type DeepLink } from '@/app/router';
import { Sidebar } from '@/features/main-modal/components/sidebar';
import { TabError } from '@/features/main-modal/components/tab-error';
import { usePageMotion } from '@/features/main-modal/page-motion';
import { pageName } from '@/features/main-modal/page-move';
import { TAB_TYPES } from '@/features/main-modal/tab-config';
import { useKeptFocus } from '@/features/main-modal/use-kept-focus';
import { WidgetsSection } from '@/features/settings/section-pages';
import { SettingsLoader } from '@/features/settings/settings-loader';

const Settings = lazyPage(() => import('@/features/settings/settings').then((m) => m.default));
const Library = lazyPage(() =>
  import('@/features/marketplace/views/library').then((m) => m.default),
);
const Discover = lazyPage(() =>
  import('@/features/marketplace/views/discover').then((m) => m.default),
);

export const preloadFirstPage = () => preloadPages([Settings, WidgetsSection]);

export default function MainModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();
  const linkKey = JSON.stringify(useDeepLink());
  const link = useMemo(() => JSON.parse(linkKey) as DeepLink, [linkKey]);

  const [lastLink, setLastLink] = useState(link);
  const [origin, setOrigin] = useState<string | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [tabsSlot, setTabsSlot] = useState<HTMLElement | null>(null);
  const visited = useRef<string[]>([]);
  const content = useRef<HTMLDivElement>(null);

  if (link && link !== lastLink) {
    setLastLink(link);

    if (link.tab !== TAB_TYPES.DISCOVER || !link.category || link.section === 'all') {
      setOrigin(null);
    } else if (lastLink?.tab === TAB_TYPES.SETTINGS) {
      setOrigin(['/settings', lastLink.section, lastLink.subSection].filter(Boolean).join('/'));
    }
  }

  const current = link ?? lastLink;
  const settled = usePageMotion(current, content);

  const discovering = current?.tab === TAB_TYPES.DISCOVER && settled?.tab === TAB_TYPES.DISCOVER;
  const shown = discovering ? current : settled;
  const shownName = pageName(shown);
  const framed =
    shown?.tab === TAB_TYPES.DISCOVER ||
    (shownName === 'about' && shown?.subSection === 'changelog');
  const parent = parentPath(shown) ?? (shown?.tab === TAB_TYPES.DISCOVER ? origin : null);

  const remember = useKeptFocus(content, JSON.stringify(shown), slot);

  useEffect(() => preloadPages([Settings, Library, Discover]), []);

  useEffect(() => {
    void import('@/features/marketplace/api/updates/update-packs').then((module) =>
      module.updateDaily(),
    );
  }, []);

  useEffect(() => {
    const trail = visited.current;

    if (!link || trail.at(-1) === linkKey) {
      return;
    }

    if (trail.at(-2) === linkKey) {
      trail.pop();
    } else {
      trail.push(linkKey);
    }
  }, [link, linkKey]);

  useEffect(
    () => () => {
      if (window.location.hash === '#/') {
        window.history.replaceState(null, '', window.location.pathname);
      }
    },
    [],
  );

  const back = () => {
    if (!parent) {
      return;
    }

    if (current?.tab !== TAB_TYPES.DISCOVER || parent === origin) {
      navigate(parent);
    } else if (visited.current.length > 1) {
      window.history.back();
    } else {
      visited.current = [];
      navigate(parent, { replace: true });
    }
  };

  const view = () => {
    if (shown?.tab === TAB_TYPES.DISCOVER) {
      return <Discover deepLinkData={shown} />;
    }

    if (shown?.tab === TAB_TYPES.LIBRARY) {
      return <Library pack={shown.subSection} />;
    }

    return <Settings section={shownName} subSection={shown?.subSection ?? null} />;
  };

  return (
    <div className="flex size-full overflow-hidden max-md:flex-col-reverse">
      <Sidebar current={pageName(current)} />

      <div className="group/page flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="modalTopBar box-border flex min-h-16 shrink-0 items-center gap-2 border-0 border-b border-solid border-border py-3 ps-8 pe-3 group-has-[.page-tabs]/page:border-transparent max-md:ps-4">
          {parent && (
            <IconButton
              variant="ghost"
              size="sm"
              label={t('common.navigation.back')}
              onClick={back}
              className="group/icon -ms-2 animate-in duration-200 fade-in motion-reduce:animate-none rtl:-scale-x-100"
            >
              <ArrowLeftIcon className="transition-[translate] duration-200 ease-out-expo group-hover/icon:-translate-x-0.5 motion-reduce:transition-none" />
            </IconButton>
          )}

          <div ref={setSlot} className="min-w-0 flex-1" />

          <IconButton
            variant="ghost"
            size="sm"
            label={t('welcome.buttons.close')}
            onClick={modalClose}
          >
            <XIcon />
          </IconButton>
        </div>

        <div ref={setTabsSlot} className="shrink-0 empty:hidden" />

        <div
          ref={content}
          onFocus={remember}
          className={cn(
            'modalTabContent box-border flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden',
            framed ? 'overflow-y-hidden' : pageScroll,
          )}
        >
          <HeaderSlot value={slot}>
            <TabsSlot value={tabsSlot}>
              <Suspense fallback={<SettingsLoader />}>
                <ErrorBoundary
                  key={shownName}
                  fallbackRender={({ error }) =>
                    isReloading() ? null : <TabError error={error} />
                  }
                >
                  {view()}
                </ErrorBoundary>
              </Suspense>
            </TabsSlot>
          </HeaderSlot>
        </div>
      </div>
    </div>
  );
}

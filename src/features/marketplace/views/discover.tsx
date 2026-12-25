import { useGlide } from '@mue/ui/motion';
import { TabLine, tabStateStyles, tabStyles } from '@mue/ui/tabs';
import { cn } from 'cn';
import { PlusIcon, WifiOffIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems, pageScroll, pageTabs } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MARKETPLACE_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { appState } from '@/lib/app-state';
import { useT, type TranslationKey } from '@/lib/i18n';

import { discoverPath, packSettingsPath, parseLocation, type DeepLink } from '@/app/router';
import { Page } from '@/features/main-modal/components/page';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { DiscoverSkeleton } from '@/features/marketplace/components/discover-skeleton';
import { Lightbox } from '@/features/marketplace/components/lightbox';
import { PackSettings } from '@/features/marketplace/components/pack-settings';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import {
  findPack,
  getLibrary,
  hasPackSettings,
  libraryStore,
  packId,
} from '@/features/marketplace/library';
import { packFromPath } from '@/features/marketplace/pack-path';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { tryTheme } from '@/features/settings/api/try-theme';
import { useFrameLook } from '@/features/settings/api/use-frame-look';

type FrameCrumb = { label: string };

type ContentProps = {
  category: string;
  deepLinkData?: DeepLink;
  onTitleChange: (title: string) => void;
};

const categoryPaths: Record<string, string> = {
  photo_packs: 'packs',
  quote_packs: 'packs',
  preset_settings: 'presets',
  widgets: 'widgets',
};

const typePaths: Record<string, string> = {
  photos: 'packs',
  quotes: 'packs',
  settings: 'presets',
  widget: 'widgets',
};
const origin = new URL(MARKETPLACE_URL).origin;
const readyTimeout = 3000;

const crumbKeys: Record<string, TranslationKey> = {
  photo_packs: 'marketplace.categories.photo_packs',
  'photo packs': 'marketplace.categories.photo_packs',
  photos: 'marketplace.categories.photo_packs',
  quote_packs: 'marketplace.categories.quote_packs',
  'quote packs': 'marketplace.categories.quote_packs',
  quotes: 'marketplace.categories.quote_packs',
  preset_settings: 'marketplace.categories.preset_settings',
  'preset settings': 'marketplace.categories.preset_settings',
  settings: 'marketplace.categories.preset_settings',
  widgets: 'marketplace.categories.widgets',
  themes: 'marketplace.categories.themes',
  collections: 'marketplace.categories.collections',
  all: 'marketplace.categories.all',
};

const sections = (
  [
    'all',
    'widgets',
    'photo_packs',
    'quote_packs',
    'preset_settings',
    'themes',
    'collections',
  ] as const
).map((name) => ({ name, label: `marketplace.categories.${name}` as const }));

const itemPath = (deep: NonNullable<DeepLink>) => {
  if (deep.category && deep.category !== 'all') {
    return categoryPaths[deep.category] || 'packs';
  }

  const item = deep.itemId ? findPack(packFromPath(deep.itemId)) : undefined;

  return (item && typePaths[item.type]) || 'packs';
};

const frameUrl = (category: string, deep: DeepLink | undefined, query: string) => {
  if (deep?.page) {
    return `${MARKETPLACE_URL}/${deep.page}?embed=true${query}`;
  }

  if (deep?.collection && !deep.itemId) {
    return `${MARKETPLACE_URL}/collection/${encodeURIComponent(deep.collection)}?embed=true${query}`;
  }

  if (deep?.itemId) {
    return `${MARKETPLACE_URL}/${itemPath(deep)}/${deep.itemId}?embed=true${query}`;
  }

  if (category === 'collections' || category === 'themes') {
    return `${MARKETPLACE_URL}/${category}?embed=true${query}`;
  }

  return `${MARKETPLACE_URL}?embed=true&type=${category}${query}`;
};

const samePage = (from: DeepLink, to: DeepLink) => {
  return (
    Boolean(from?.packSettings || to?.packSettings) &&
    from?.itemId === to?.itemId &&
    from?.tab === to?.tab
  );
};

function DiscoverContent({ category, deepLinkData, onTitleChange }: ContentProps) {
  const t = useT();
  const { installItem, uninstallItem } = useMarketplaceInstall();
  const addToLibrary = useAddPack();
  const offline = useOffline();
  const preview = useStore(appState, (state) => state.showWelcome);

  const [lightbox, setLightbox] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const frameVisit = useRef<number>(undefined);

  const look = useFrameLook();

  const settingsId =
    deepLinkData?.packSettings && deepLinkData.itemId ? packFromPath(deepLinkData.itemId) : null;

  const query = `${preview ? '&preview=true' : ''}&theme=${look.theme}&features=widgets,themes`;

  const [path] = useHashLocation();

  const [src] = useState(() => frameUrl(category, deepLinkData, query));
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  const claimEntry = (link: DeepLink | undefined) => {
    const listed = link?.category && !link.page && link.category !== 'collections';
    const list = listed ? link.category : 'all';

    frameVisit.current = performance.timeOrigin + performance.now();
    window.history.replaceState({ visit: frameVisit.current, list }, '');
  };

  const visit = useEffectEvent((event: HashChangeEvent) => {
    const link = parseLocation(new URL(event.newURL).hash.slice(1));

    if (link?.tab !== 'discover') {
      return;
    }

    if (!link.itemId && !link.page && !link.collection) {
      onTitleChange('');
    }

    if (samePage(parseLocation(new URL(event.oldURL).hash.slice(1)), link)) {
      window.history.replaceState({ ...window.history.state, visit: frameVisit.current }, '');
      return;
    }

    if (event.oldURL !== event.newURL && window.history.state?.visit === frameVisit.current) {
      return;
    }

    setLoaded(false);
    setLoading(true);
    frame.current?.contentWindow?.location.replace(frameUrl(link.category || 'all', link, query));
    claimEntry(link);
  });

  const follow = useEffectEvent((href: string) => {
    const state = window.history.state;
    const listing = href === '/marketplace';
    const section = listing ? state?.list : deepLinkData?.page ? 'all' : category;
    const next = discoverPath(href, section, deepLinkData?.collection);

    if (listing) {
      onTitleChange('');
    }

    if (next && next !== path) {
      navigate(next, { replace: true, state });
    }
  });

  const openSettings = useEffectEvent(() => navigate(packSettingsPath(path)));

  const addPack = useEffectEvent(addToLibrary);

  const claimInitial = useEffectEvent(() => claimEntry(deepLinkData));

  useEffect(() => {
    claimInitial();
    const change = (event: HashChangeEvent) => visit(event);

    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  const sendLook = useEffectEvent(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'marketplace:config', payload: look },
      MARKETPLACE_URL,
    );
  });

  const sendLibrary = useEffectEvent(() => {
    const installed = getLibrary().installed.flatMap(({ id, name }) => [id, name].filter(Boolean));

    frame.current?.contentWindow?.postMessage(
      { type: 'marketplace:library', payload: { installed } },
      MARKETPLACE_URL,
    );
  });

  useEffect(() => sendLook(), [look]);

  useEffect(() => {
    if (!loaded) {
      return;
    }

    const timer = setTimeout(() => setLoading(false), readyTimeout);

    return () => clearTimeout(timer);
  }, [loaded]);

  useEffect(() => {
    const post = (type: string, payload: unknown) => {
      return frame.current?.contentWindow?.postMessage({ type, payload }, MARKETPLACE_URL);
    };

    const announce = (id: string | undefined, installed: boolean) => {
      const pack = getLibrary().installed.find((item) => packId(item) === id);
      const settings = installed && pack !== undefined && hasPackSettings(pack);

      return post('marketplace:item:installed', { id, installed, settings });
    };

    const receive = (event: MessageEvent) => {
      if (event.origin !== origin) {
        return;
      }

      const { type, payload } = event.data ?? {};

      switch (type) {
        case 'marketplace:ready':
          if (event.source === frame.current?.contentWindow) {
            sendLook();
            sendLibrary();
            setLoading(false);
          }

          break;
        case 'marketplace:item:install': {
          const item: MarketplaceItem | undefined = payload?.item;

          if (!item) {
            break;
          }

          const id = item.id || item.name;

          if (!item.type) {
            void addPack(item);
            break;
          }

          fetchMarketplaceItem(id)
            .then((data) => installItem(data.type, data))
            .catch((error) => {
              console.error('Failed to fetch item from API, using iframe data:', error);
              installItem(item.type, item);
            })
            .finally(() => announce(id, Boolean(findPack(id))));

          break;
        }
        case 'marketplace:item:uninstall': {
          const item: MarketplaceItem | undefined = payload?.item;

          if (!item) {
            break;
          }

          uninstallItem(item.id || item.name);
          announce(item.id || item.name, false);
          break;
        }
        case 'marketplace:item:check-installed':
          if (payload?.id) {
            announce(
              payload.id,
              getLibrary().installed.some((item) => item.id === payload.id),
            );
          }

          break;
        case 'marketplace:theme:apply':
          tryTheme(payload?.theme);
          break;
        case 'marketplace:item:settings':
          if (payload?.id) {
            openSettings();
          }

          break;
        case 'marketplace:breadcrumbs':
          if (payload?.breadcrumbs) {
            const crumbs: FrameCrumb[] = payload.breadcrumbs;
            const label = crumbs.at(-1)?.label ?? '';
            const key = crumbKeys[label.toLowerCase()];

            onTitleChange(key ? t(key) : label);
          }

          break;
        case 'marketplace:lightbox':
          if (payload?.photo) {
            setLightbox(payload.photo.url);
          }

          break;
        case 'marketplace:navigate':
          if (payload?.itemId) {
            navigate(`/discover/item/${payload.itemId}`);
          } else if (payload?.category) {
            navigate(`/discover/${payload.category}`);
          }

          break;
        case 'marketplace:navigation':
          if (payload?.path) {
            follow(payload.path);
          }

          break;
      }
    };

    const restored = libraryStore.subscribe(({ installed }, previous) => {
      installed
        .filter((item) => !previous.installed.some((other) => packId(other) === packId(item)))
        .forEach((item) => announce(packId(item), true));

      if (installed !== previous.installed) {
        sendLibrary();
      }
    });

    window.addEventListener('message', receive);

    return () => {
      window.removeEventListener('message', receive);
      restored();
    };
  }, [installItem, uninstallItem, onTitleChange, t]);

  if (offline) {
    return (
      <EmptyState
        className={emptyItems}
        icon={<WifiOffIcon />}
        title={t('marketplace.offline.title')}
        description={t('marketplace.offline.description')}
      />
    );
  }

  return (
    <div className="relative min-h-0 flex-1 md:ps-4">
      <Lightbox img={lightbox} onClose={() => setLightbox(null)} />

      {loading && !settingsId && (
        <DiscoverSkeleton
          item={Boolean(deepLinkData?.itemId)}
          themes={category === 'themes'}
          featured={['all', 'photo_packs'].includes(category)}
        />
      )}

      <iframe
        ref={frame}
        src={src}
        onLoad={() => setLoaded(true)}
        title={t('marketplace.title')}
        inert={settingsId !== null}
        className={cn(
          'block size-full border-0 transition-opacity duration-200 ease-in-out',
          (loading || settingsId) && 'opacity-0',
        )}
      />

      <div className={cn(pageScroll, 'absolute inset-0', !settingsId && 'hidden')}>
        <Page
          path={settingsId}
          className="box-border flex min-h-full w-full max-w-[860px] flex-col gap-6 pb-6"
        >
          {settingsId && <PackSettings id={settingsId} />}
        </Page>
      </div>
    </div>
  );
}

function Discover({ deepLinkData }: Pick<ContentProps, 'deepLinkData'>) {
  const t = useT();
  const glide = useGlide();
  const [title, setTitle] = useState('');

  const category = sections.find(({ name }) => name === deepLinkData?.category)?.name ?? 'all';
  const nested = Boolean(deepLinkData?.itemId || deepLinkData?.collection || deepLinkData?.page);

  const settings = Boolean(deepLinkData?.packSettings);
  const tabs = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const open = tabs.current?.querySelector('[aria-current]');

    open?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [category, settings]);

  return (
    <>
      {!settings && (
        <Header title={(nested && title) || t('app.tabs.discover')}>
          {!nested && (
            <Button
              type="linkButton"
              href={`${MARKETPLACE_URL}/create`}
              icon={<PlusIcon />}
              label={t('marketplace.create')}
            />
          )}
        </Header>
      )}

      <nav
        ref={tabs}
        aria-label={t('app.tabs.discover')}
        className={cn(
          'flex shrink-0 overflow-x-auto border-0 border-b border-solid border-border [scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-48px),transparent)]',
          settings ? 'hidden' : pageTabs,
        )}
      >
        {sections.map(({ name, label }) => {
          const active = category === name;
          const path = `/discover/${name}`;

          return (
            <button
              key={name}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(path, { replace: window.location.hash === `#${path}` })}
              className={cn(tabStyles, tabStateStyles(active))}
            >
              {t(label)}
              {active && <TabLine glide={glide} />}
            </button>
          );
        })}
      </nav>

      <DiscoverContent category={category} onTitleChange={setTitle} deepLinkData={deepLinkData} />
    </>
  );
}

export default Discover;

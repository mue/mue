import { tabStateStyles, tabStyles } from '@mue/ui/tabs';
import { cn } from 'cn';
import { PlusIcon, WifiOffIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems, subtitleStyle } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MARKETPLACE_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { appState } from '@/lib/app-state';
import { useT, type TranslationKey } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { discoverPath, parseLocation, type DeepLink } from '@/app/router';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { ItemSettingsModal } from '@/features/marketplace/components/item-settings-modal';
import { Lightbox } from '@/features/marketplace/components/lightbox';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import {
  getLibrary,
  hasPackSettings,
  isPackEnabled,
  packId,
  useLibrary,
} from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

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
};

const typePaths: Record<string, string> = { photos: 'packs', quotes: 'packs', settings: 'presets' };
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
  collections: 'marketplace.categories.collections',
  all: 'marketplace.categories.all',
};

const sections = (
  ['all', 'photo_packs', 'quote_packs', 'preset_settings', 'collections'] as const
).map((name) => ({ name, label: `marketplace.categories.${name}` as const }));

const resolvedTheme = (theme: string) => {
  return theme === 'auto'
    ? matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : theme;
};

const readInstalled = (): MarketplaceItem[] => getLibrary().installed;

const itemPath = (deep: NonNullable<DeepLink>) => {
  if (deep.category && deep.category !== 'all') {
    return categoryPaths[deep.category] || 'packs';
  }

  const item = readInstalled().find(
    (entry) => entry.name === deep.itemId || entry.id === deep.itemId,
  );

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

  if (category === 'collections') {
    return `${MARKETPLACE_URL}/collections?embed=true${query}`;
  }

  return `${MARKETPLACE_URL}?embed=true&type=${category}${query}`;
};

function DiscoverContent({ category, deepLinkData, onTitleChange }: ContentProps) {
  const t = useT();
  const { installItem, uninstallItem } = useMarketplaceInstall();
  const offline = useOffline();
  const preview = useStore(appState, (state) => state.showWelcome);

  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const theme = resolvedTheme(useSetting('app.theme'));

  const settingsPack = useLibrary(({ installed }) =>
    installed.find((item) => packId(item) === settingsId),
  );

  const query = `${preview ? '&preview=true' : ''}&theme=${theme}`;

  const [path] = useHashLocation();

  const [src] = useState(() => frameUrl(category, deepLinkData, query));
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  const claimEntry = (link: DeepLink | undefined) => {
    const listed = link?.category && !link.page && link.category !== 'collections';

    window.history.replaceState({ framed: true, list: listed ? link.category : 'all' }, '');
  };

  const visit = useEffectEvent((event: HashChangeEvent) => {
    const link = parseLocation(new URL(event.newURL).hash.slice(1));

    if (link?.tab !== 'discover') {
      return;
    }

    if (!link.itemId && !link.page && !link.collection) {
      onTitleChange('');
    }

    if (event.oldURL !== event.newURL && window.history.state?.framed) {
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

  const claimInitial = useEffectEvent(() => claimEntry(deepLinkData));

  useEffect(() => {
    claimInitial();
    const change = (event: HashChangeEvent) => visit(event);

    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage(
      { type: 'marketplace:config', payload: { theme } },
      MARKETPLACE_URL,
    );
  }, [theme]);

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
      const pack = readInstalled().find((item) => packId(item) === id);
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
            setLoading(false);
          }

          break;
        case 'marketplace:item:install': {
          const item: MarketplaceItem | undefined = payload?.item;

          if (!item) {
            break;
          }

          const id = item.id || item.name;

          fetchMarketplaceItem(id)
            .then((data) => installItem(data.type, data))
            .catch((error) => {
              console.error('Failed to fetch item from API, using iframe data:', error);
              installItem(item.type, item);
            })
            .finally(() => announce(id, true));

          break;
        }
        case 'marketplace:item:uninstall': {
          const item: MarketplaceItem | undefined = payload?.item;

          if (!item) {
            break;
          }

          uninstallItem(item.type, item.name || item.display_name || '');
          announce(item.id || item.name, false);
          break;
        }
        case 'marketplace:item:check-installed':
          if (payload?.id) {
            announce(
              payload.id,
              readInstalled().some((item) => item.id === payload.id),
            );
          }

          break;
        case 'marketplace:item:settings':
          if (payload?.id) {
            setSettingsId(payload.id);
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

    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [installItem, uninstallItem, onTitleChange, t]);

  const load = () => {
    setLoaded(true);

    frame.current?.contentWindow?.postMessage(
      { type: 'marketplace:theme', payload: { theme } },
      MARKETPLACE_URL,
    );
  };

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
    <div className="relative min-h-0 flex-1">
      <Lightbox img={lightbox} onClose={() => setLightbox(null)} />

      {settingsPack && (
        <ItemSettingsModal
          key={settingsId}
          pack={settingsPack}
          isOpen
          onClose={() => setSettingsId(null)}
          isEnabled={isPackEnabled(settingsPack)}
        />
      )}

      {loading && (
        <div className="flex flex-col items-center gap-[15px] absolute top-[20%] left-1/2 z-10 -translate-1/2">
          <div className="spinner" />
          <span className={subtitleStyle}>{t('app.loading')}</span>
        </div>
      )}

      <iframe
        ref={frame}
        src={src}
        onLoad={load}
        title={t('marketplace.title')}
        className="block size-full border-0 transition-opacity duration-200 ease-in-out"
        style={{ opacity: loading ? 0 : 1 }}
      />
    </div>
  );
}

function Discover({ deepLinkData }: Pick<ContentProps, 'deepLinkData'>) {
  const t = useT();
  const [title, setTitle] = useState('');

  const category = sections.find(({ name }) => name === deepLinkData?.category)?.name ?? 'all';
  const nested = Boolean(deepLinkData?.itemId || deepLinkData?.collection || deepLinkData?.page);

  return (
    <>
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

      <nav
        aria-label={t('app.tabs.discover')}
        className="flex shrink-0 overflow-x-auto border-0 border-b border-solid border-border px-5 [scrollbar-width:none] max-md:px-1"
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
            </button>
          );
        })}
      </nav>

      <DiscoverContent category={category} onTitleChange={setTitle} deepLinkData={deepLinkData} />
    </>
  );
}

export default Discover;

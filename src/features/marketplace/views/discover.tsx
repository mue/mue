import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { emptyItems, lateFade, subtitleStyle } from '@/components/classes';
import { EmptyState } from '@/components/ui/empty-state';
import { MARKETPLACE_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { appState } from '@/lib/app-state';
import { useT, type TranslationKey } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { discoverPath, parseLocation, type DeepLink } from '@/app/router';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { Lightbox } from '@/features/marketplace/components/lightbox';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import { getLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type FrameCrumb = { label: string; href?: string; clickable?: boolean };
export type Breadcrumb = { label: string; route?: string };

type ContentProps = {
  category: string;
  deepLinkData?: DeepLink;
  onBreadcrumbsChange?: (crumbs: Breadcrumb[]) => void;
};

const categoryPaths: Record<string, string> = {
  photo_packs: 'packs',
  quote_packs: 'packs',
  preset_settings: 'presets',
};

const typePaths: Record<string, string> = { photos: 'packs', quotes: 'packs', settings: 'presets' };
const origin = new URL(MARKETPLACE_URL).origin;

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

const crumbCategories: Record<string, string> = {
  'photo packs': 'photo_packs',
  'quote packs': 'quote_packs',
  'preset settings': 'preset_settings',
  collections: 'collections',
  marketplace: 'all',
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

function DiscoverContent({ category, deepLinkData, onBreadcrumbsChange }: ContentProps) {
  const t = useT();
  const { installItem, uninstallItem } = useMarketplaceInstall();
  const offline = useOffline();
  const preview = useStore(appState, (state) => state.showWelcome);

  const [lightbox, setLightbox] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const theme = resolvedTheme(useSetting('app.theme'));

  const query = `${preview ? '&preview=true' : ''}&theme=${theme}`;

  const [path] = useHashLocation();

  const [src] = useState(() => frameUrl(category, deepLinkData, query));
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
      onBreadcrumbsChange?.([]);
    }

    if (event.oldURL !== event.newURL && window.history.state?.framed) {
      return;
    }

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
      onBreadcrumbsChange?.([]);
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

  useEffect(() => () => onBreadcrumbsChange?.([]), [onBreadcrumbsChange]);

  useEffect(() => {
    const post = (type: string, payload: unknown) => {
      return frame.current?.contentWindow?.postMessage({ type, payload }, MARKETPLACE_URL);
    };

    const announce = (id: string | undefined, installed: boolean) => {
      return post('marketplace:item:installed', { id, installed });
    };

    const receive = (event: MessageEvent) => {
      if (event.origin !== origin) {
        return;
      }

      const { type, payload } = event.data ?? {};

      switch (type) {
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
        case 'marketplace:breadcrumbs':
          if (payload?.breadcrumbs && onBreadcrumbsChange) {
            const crumbs: FrameCrumb[] = payload.breadcrumbs;

            onBreadcrumbsChange(
              crumbs.map(({ label, href, clickable }, index) => {
                const lower = label.toLowerCase();
                const key = crumbKeys[lower];

                return {
                  label: key ? t(key) : label,
                  route:
                    clickable && href && index < crumbs.length - 1
                      ? (discoverPath(href, crumbCategories[lower]) ?? undefined)
                      : undefined,
                };
              }),
            );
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
  }, [installItem, uninstallItem, onBreadcrumbsChange, t]);

  const load = () => {
    setLoading(false);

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
    <div className="relative -mx-8 -mt-6 -mb-8 min-h-0 flex-1">
      <Lightbox img={lightbox} onClose={() => setLightbox(null)} />

      {loading && (
        <div
          className={cn(
            'flex flex-col items-center gap-[15px] absolute top-[20%] left-1/2 z-10 -translate-1/2',
            lateFade,
          )}
        >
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

type Props = Pick<ContentProps, 'deepLinkData' | 'onBreadcrumbsChange'> & {
  currentTab: string;
  onSectionChange?: (label: string, name: string, chosen?: boolean) => void;
};

function Discover({ currentTab, onSectionChange, deepLinkData, onBreadcrumbsChange }: Props) {
  const t = useT();

  return (
    <Tabs
      currentTab={currentTab}
      onSectionChange={onSectionChange}
      persistent
      deepLinkData={deepLinkData}
    >
      {sections.map(({ name, label }) => (
        <TabPanel key={name} label={t(label)} name={name}>
          <DiscoverContent
            category={name}
            onBreadcrumbsChange={onBreadcrumbsChange}
            deepLinkData={deepLinkData}
          />
        </TabPanel>
      ))}
    </Tabs>
  );
}

export default Discover;

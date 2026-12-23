import { useEffect, useRef, useState } from 'react';
import { MdOutlineWifiOff } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { API_URL, MARKETPLACE_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import { Lightbox } from '@/features/marketplace/components/lightbox';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { useStore } from 'zustand';
import { useSetting } from '@/lib/settings';
import { appState } from '@/lib/app-state';
import { getLibrary } from '@/features/marketplace/library';
import { emptyItems, emptyMessage, subtitleStyle } from '@/components/classes';

type Crumb = { label: string; href?: string; clickable?: boolean };
type DeepLink = {
  section?: string | null;
  category?: string;
  itemId?: string;
  collection?: string;
} | null;

type ContentProps = {
  category: string;
  deepLinkData?: DeepLink;
  onBreadcrumbsChange?: (crumbs: Crumb[]) => void;
};

const categoryPaths: Record<string, string> = {
  photo_packs: 'packs',
  quote_packs: 'packs',
  preset_settings: 'presets',
};
const typePaths: Record<string, string> = { photos: 'packs', quotes: 'packs', settings: 'presets' };
const origin = new URL(MARKETPLACE_URL).origin;

const sections = (
  ['all', 'photo_packs', 'quote_packs', 'preset_settings', 'collections'] as const
).map((name) => ({ name, label: `marketplace.categories.${name}` as const }));

const resolvedTheme = (theme: string) =>
  theme === 'auto'
    ? matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : theme;

const readInstalled = (): MarketplaceItem[] => getLibrary().installed;

const itemPath = (deep: NonNullable<DeepLink>) => {
  if (deep.category && deep.category !== 'all') return categoryPaths[deep.category] || 'packs';
  const item = readInstalled().find(
    (entry) => entry.name === deep.itemId || entry.id === deep.itemId,
  );
  return (item && typePaths[item.type]) || 'packs';
};

const frameUrl = (category: string, deep: DeepLink | undefined, query: string) => {
  if (deep?.collection && !deep.itemId) {
    return `${MARKETPLACE_URL}/collection/${encodeURIComponent(deep.collection)}?embed=true${query}`;
  }
  if (deep?.itemId) return `${MARKETPLACE_URL}/${itemPath(deep)}/${deep.itemId}?embed=true${query}`;
  if (category === 'collections') return `${MARKETPLACE_URL}/collections?embed=true${query}`;
  return `${MARKETPLACE_URL}?embed=true&type=${category}${query}`;
};

function DiscoverContent({ category, deepLinkData, onBreadcrumbsChange }: ContentProps) {
  const t = useT();
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const { installItem, uninstallItem } = useMarketplaceInstall();
  const offlineMode = useSetting('app.offlineMode');
  const preview = useStore(appState, (state) => state.showWelcome);
  const theme = resolvedTheme(useSetting('app.theme'));

  const src = frameUrl(category, deepLinkData, `${preview ? '&preview=true' : ''}&theme=${theme}`);

  useEffect(() => () => onBreadcrumbsChange?.([]), [onBreadcrumbsChange]);

  useEffect(() => {
    const post = (type: string, payload: unknown) =>
      frame.current?.contentWindow?.postMessage({ type, payload }, MARKETPLACE_URL);
    const announce = (id: string | undefined, installed: boolean) =>
      post('marketplace:item:installed', { id, installed });

    const navigation = (path: string) => {
      const [root, kind, id, item] = path.split('/').filter(Boolean);
      if (root !== 'marketplace' || !id) return;
      if (kind !== 'collection') navigate(`/discover/item/${id}`);
      else navigate(item ? `/discover/collection/${id}/${item}` : `/discover/collection/${id}`);
    };

    const receive = (event: MessageEvent) => {
      if (event.origin !== origin) return;
      const { type, payload } = event.data ?? {};

      switch (type) {
        case 'marketplace:item:install': {
          const item: MarketplaceItem | undefined = payload?.item;
          if (!item) break;
          const id = item.id || item.name;
          fetch(`${API_URL}/marketplace/item/${id}`)
            .then((response) => response.json())
            .then(({ data }) => installItem(data.type, data))
            .catch((error) => {
              console.error('Failed to fetch item from API, using iframe data:', error);
              installItem(item.type, item);
            })
            .finally(() => announce(id, true));
          break;
        }
        case 'marketplace:item:uninstall': {
          const item: MarketplaceItem | undefined = payload?.item;
          if (!item) break;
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
            onBreadcrumbsChange(payload.breadcrumbs);
            if (payload.breadcrumbs.length > 0) {
              const content = document.querySelector('.modalTabContent');
              if (content) content.scrollTop = 0;
            }
          }
          break;
        case 'marketplace:lightbox':
          if (payload?.photo) setLightbox(payload.photo.url);
          break;
        case 'marketplace:navigate':
          if (payload?.itemId) navigate(`/discover/item/${payload.itemId}`);
          else if (payload?.category) navigate(`/discover/${payload.category}`);
          break;
        case 'marketplace:navigation':
          if (payload?.path) navigation(payload.path);
          break;
      }
    };

    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [installItem, uninstallItem, onBreadcrumbsChange, navigate]);

  const load = () => {
    setLoaded(src);
    onBreadcrumbsChange?.([]);
    frame.current?.contentWindow?.postMessage(
      { type: 'marketplace:theme', payload: { theme } },
      MARKETPLACE_URL,
    );
  };

  if (!navigator.onLine || offlineMode) {
    return (
      <div className={emptyItems}>
        <div className={emptyMessage}>
          <MdOutlineWifiOff />
          <h1>{t('marketplace.offline.title')}</h1>
          <p className="description">{t('marketplace.offline.description')}</p>
        </div>
      </div>
    );
  }

  const loading = loaded !== src;

  return (
    <div className="relative min-h-screen w-full">
      <Lightbox img={lightbox} onClose={() => setLightbox(null)} />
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
        scrolling="no"
        title={t('marketplace.title')}
        className="h-[1500px] min-h-screen w-full border-0 transition-opacity duration-200 ease-in-out"
        style={{ opacity: loading ? 0 : 1 }}
      />
    </div>
  );
}

type Props = Pick<ContentProps, 'deepLinkData' | 'onBreadcrumbsChange'> & {
  currentTab: string;
  onSectionChange?: (label: string, name: string) => void;
};

export function Discover({
  currentTab,
  onSectionChange,
  deepLinkData,
  onBreadcrumbsChange,
}: Props) {
  const t = useT();

  return (
    <Tabs
      currentTab={currentTab}
      onSectionChange={onSectionChange}
      sections={sections}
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

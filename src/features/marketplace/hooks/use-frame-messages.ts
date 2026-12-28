import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';

import { MARKETPLACE_URL } from '@/config/constants';
import { getTexts, useLanguage, useT, type TranslationKey } from '@/lib/i18n';

import { packSettingsPath } from '@/app/router';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import {
  findPack,
  getLibrary,
  hasPackSettings,
  libraryStore,
  packId,
  type Library,
} from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { tryTheme } from '@/features/settings/api/theme/try-theme';
import { useFrameLook } from '@/features/settings/api/theme/use-frame-look';

type Payload = {
  id?: string;
  item?: MarketplaceItem;
  itemId?: string;
  category?: string;
  path?: string;
  theme?: Parameters<typeof tryTheme>[0];
  photo?: { url: string };
  breadcrumbs?: { label: string }[];
  headed?: boolean;
};

type Options = {
  frame: RefObject<HTMLIFrameElement | null>;
  onReady: () => void;
  onNavigate: (href: string) => void;
  onPhoto: (url: string) => void;
  onTitleChange: (title: string) => void;
};

const SITE_ORIGIN = new URL(MARKETPLACE_URL).origin;

const OTHER_TITLES: Record<string, TranslationKey> = {
  themes: 'marketplace.categories.themes',
  setups: 'marketplace.categories.preset_settings',
  collections: 'marketplace.categories.collections',
  all: 'marketplace.categories.all',
};

function titleKey(label: string) {
  const name = label.toLowerCase();
  const category = typeKeys[name.replace(' ', '_')];

  return category ? (`marketplace.categories.${category}` as const) : OTHER_TITLES[name];
}

export function useFrameMessages({ frame, onReady, onNavigate, onPhoto, onTitleChange }: Options) {
  const t = useT();
  const [path] = useHashLocation();
  const language = useLanguage();
  const look = useFrameLook();
  const addPack = useAddPack();
  const { installItem, uninstallItem } = useMarketplaceInstall();

  const ready = useRef(false);

  const post = (type: string, payload: unknown) => {
    if (!ready.current) {
      return;
    }

    try {
      frame.current?.contentWindow?.postMessage({ type, payload }, SITE_ORIGIN);
    } catch {
      ready.current = false;
    }
  };

  const sendWords = useEffectEvent(() => {
    post('marketplace:words', { language, words: getTexts(language, 'marketplace') });
  });

  const sendLook = useEffectEvent(() => post('marketplace:config', look));

  const sendLibrary = () => {
    const installed = getLibrary().installed.flatMap(({ id, name }) => [id, name].filter(Boolean));

    post('marketplace:library', { installed });
  };

  const announce = (id: string, installed: boolean) => {
    const pack = getLibrary().installed.find((item) => packId(item) === id);
    const settings = installed && pack !== undefined && hasPackSettings(pack);

    post('marketplace:item:installed', { id, installed, settings });
  };

  const installFromPage = async (item: MarketplaceItem) => {
    const id = packId(item);

    try {
      const latest = await fetchMarketplaceItem(id);

      installItem(latest.type, latest);
    } catch (error) {
      console.error('Failed to fetch item from API, using iframe data:', error);
      installItem(item.type, item);
    }

    announce(id, Boolean(findPack(id)));
  };

  const receive = useEffectEvent(({ origin, source, data }: MessageEvent) => {
    if (origin !== SITE_ORIGIN) {
      return;
    }

    if (source === frame.current?.contentWindow) {
      ready.current = true;
    }

    const payload: Payload = data?.payload ?? {};
    const { id, item } = payload;

    switch (data?.type) {
      case 'marketplace:ready':
        if (source === frame.current?.contentWindow) {
          sendWords();
          sendLook();
          sendLibrary();
          onReady();
        }

        break;
      case 'marketplace:item:install':
        if (item) {
          void (item.type ? installFromPage(item) : addPack(item));
        }

        break;
      case 'marketplace:item:uninstall':
        if (item) {
          uninstallItem(packId(item));
          announce(packId(item), false);
        }

        break;
      case 'marketplace:item:check-installed':
        if (id) {
          announce(
            id,
            getLibrary().installed.some((pack) => pack.id === id),
          );
        }

        break;
      case 'marketplace:item:settings':
        if (id) {
          navigate(packSettingsPath(path));
        }

        break;
      case 'marketplace:theme:apply':
        tryTheme(payload.theme);
        break;
      case 'marketplace:breadcrumbs':
        if (payload.breadcrumbs) {
          const label = payload.breadcrumbs.at(payload.headed ? -2 : -1)?.label ?? '';
          const key = titleKey(label);

          onTitleChange(key ? t(key) : label);
        }

        break;
      case 'marketplace:lightbox':
        if (payload.photo) {
          onPhoto(payload.photo.url);
        }

        break;
      case 'marketplace:navigate':
        if (payload.itemId) {
          navigate(`/discover/item/${payload.itemId}`);
        } else if (payload.category) {
          navigate(`/discover/${payload.category}`);
        }

        break;
      case 'marketplace:navigation':
        if (payload.path) {
          onNavigate(payload.path);
        }

        break;
    }
  });

  const update = useEffectEvent(({ installed }: Library, previous: Library) => {
    if (installed === previous.installed) {
      return;
    }

    const had = new Set(previous.installed.map(packId));

    installed
      .map(packId)
      .filter((id) => !had.has(id))
      .forEach((id) => announce(id, true));

    sendLibrary();
  });

  useEffect(() => sendLook(), [look]);
  useEffect(() => sendWords(), [language]);

  useEffect(() => {
    const message = (event: MessageEvent) => receive(event);
    const stop = libraryStore.subscribe((library, previous) => update(library, previous));

    window.addEventListener('message', message);

    return () => {
      window.removeEventListener('message', message);
      stop();
    };
  }, []);
}

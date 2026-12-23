import type { MarketplaceItem } from '@/features/marketplace/types';

type DefaultPack = { id: string; enabled: boolean };

const readJSON = <T>(key: string, fallback: string): T =>
  JSON.parse(localStorage.getItem(key) || fallback);

const SOURCE_KEYS = ['backgroundType', 'oldBackgroundType', 'quoteType', 'oldQuoteType'];

function restore(saved: Record<string, string | null>) {
  for (const [key, value] of Object.entries(saved)) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
}

export async function migrateAPIUsersToPhotoPacks() {
  if (localStorage.getItem('api_migration_completed') === 'true') return;

  const backgroundType = localStorage.getItem('backgroundType');
  const installed = readJSON<MarketplaceItem[]>('installed', '[]');

  if (!backgroundType && installed.length === 0) {
    localStorage.setItem('api_migration_completed', 'true');
    return;
  }

  const backgroundAPI = localStorage.getItem('backgroundAPI') || 'mue';
  const wasUsingAPIBackgrounds = backgroundType === 'api';
  const wasUsingAPIQuotes = localStorage.getItem('quoteType') === 'api';

  const { default: variables } = await import('@/config/variables');
  const { default: defaultPacks } = await import('@/config/default-packs.json');
  const { install } = await import('@/features/marketplace/api/install');
  const { refreshAPIPackCache } = await import('@/features/background/api/photo-pack-api');

  const installedIds = installed.map((pack) => pack.id || pack.name);
  const photoPacks: DefaultPack[] = defaultPacks.photos || [];
  const quotePacks: DefaultPack[] = defaultPacks.quotes || [];
  const enabledPacks: Record<string, boolean> = {};
  const packSettings: Record<string, object> = {};
  const sources = Object.fromEntries(SOURCE_KEYS.map((key) => [key, localStorage.getItem(key)]));

  const fetchItem = async (id: string) => {
    const response = await fetch(`${variables.constants.API_URL}/marketplace/item/${id}`);
    return (await response.json()).data as MarketplaceItem | undefined;
  };

  if (wasUsingAPIBackgrounds) {
    const quality = localStorage.getItem('apiQuality') || 'high';
    const settingsFor: Record<string, object> = {
      mue: {
        quality: quality === 'low' ? 'datasaver' : quality,
        categories: readJSON<string[]>('apiCategories', '["nature"]'),
      },
      unsplash: { collections: localStorage.getItem('unsplashCollections') || '' },
    };

    for (const pack of photoPacks) {
      try {
        if (installedIds.includes(pack.id)) {
          const existing = installed.find((item) => item.id === pack.id);
          if (existing) enabledPacks[pack.id] = existing.api_provider === backgroundAPI;
          continue;
        }

        const data = await fetchItem(pack.id);
        if (data?.type !== 'photos' || !data.id) continue;

        const settings = settingsFor[data.api_provider ?? ''];
        if (settings) packSettings[data.id] = settings;

        install('photos', data, false, false);
        const active = data.api_provider === backgroundAPI;
        enabledPacks[data.id] = active;
        if (active && data.api_enabled && !data.requires_api_key) void refreshAPIPackCache(data.id);
      } catch (error) {
        console.error(`[Migration] Failed to install photo pack ${pack.id}:`, error);
      }
    }
  } else {
    for (const pack of photoPacks) {
      try {
        if (installedIds.includes(pack.id)) continue;
        const data = await fetchItem(pack.id);
        if (data?.type === 'photos' && data.id) {
          install('photos', data, false, false);
          enabledPacks[data.id] = pack.enabled;
        }
      } catch (error) {
        console.error(`[Migration] Failed to install photo pack ${pack.id}:`, error);
      }
    }
  }

  for (const pack of quotePacks) {
    try {
      if (installedIds.includes(pack.id)) {
        enabledPacks[pack.id] = true;
        continue;
      }
      const data = await fetchItem(pack.id);
      if (data?.type === 'quotes' && data.id) {
        install('quotes', data, false, false);
        enabledPacks[data.id] = true;
      }
    } catch (error) {
      console.error(`[Migration] Failed to install quote pack ${pack.id}:`, error);
    }
  }

  restore(sources);
  if (wasUsingAPIBackgrounds) {
    localStorage.setItem('backgroundType', 'photo_pack');
    localStorage.removeItem('imageQueue');
  }
  if (wasUsingAPIQuotes) localStorage.setItem('quoteType', 'quote_pack');

  for (const [id, settings] of Object.entries(packSettings)) {
    const key = `photopack_settings_${id}`;
    localStorage.setItem(key, JSON.stringify({ ...readJSON<object>(key, '{}'), ...settings }));
  }

  localStorage.setItem(
    'enabledPacks',
    JSON.stringify({ ...readJSON<Record<string, boolean>>('enabledPacks', '{}'), ...enabledPacks }),
  );
  localStorage.setItem('api_migration_completed', 'true');
}

import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { readJSON, writeJSON, type Pack, type PackHandler } from '@/features/marketplace/api/types';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { requestNewBackground } from '@/lib/ui';
import { getRawSetting, removeRawSetting, setRawSetting } from '@/lib/settings';

type PackPhoto = { url?: { default?: string } };
type ApiCache = Record<
  string,
  { photos: unknown[]; last_fetched: number; last_refresh_attempt: number }
>;

function installApiPack(pack: Pack, hasPhotos: boolean) {
  const id = pack.id as string;
  const defaults = Object.fromEntries(
    (pack.settings_schema ?? []).map((field) => [field.key, field.default || '']),
  );
  writeJSON(`photopack_settings_${id}`, defaults);

  writeJSON('api_pack_cache', {
    ...readJSON<ApiCache>('api_pack_cache', {}),
    [id]: { photos: [], last_fetched: 0, last_refresh_attempt: 0 },
  });

  if (!hasPhotos) writeJSON('photo_packs', []);
  if (!pack.requires_api_key) refreshAPIPackCache(id);
}

export const photoPackHandler: PackHandler = {
  install: (pack) => {
    const photos = readJSON<PackPhoto[]>('photo_packs', []);

    if (pack.api_enabled) installApiPack(pack, photos.length > 0);
    else writeJSON('photo_packs', [...photos, ...((pack.photos ?? []) as PackPhoto[])]);

    if (getRawSetting('backgroundType') !== 'photo_pack') {
      setRawSetting('oldBackgroundType', String(getRawSetting('backgroundType')));
    }
    setRawSetting('backgroundType', 'photo_pack');
    removeRawSetting('backgroundchange');
    clearQueuesOnSettingChange('packInstall');

    const background = document.getElementById('backgroundImage');
    return { refresh: background?.style.backgroundImage ? undefined : requestNewBackground };
  },

  uninstall: (pack, { name, installed }) => {
    if (pack.api_enabled) {
      const cache = readJSON<ApiCache>('api_pack_cache', {});
      delete cache[pack.id as string];
      writeJSON('api_pack_cache', cache);
      writeJSON(
        'api_packs_ready',
        readJSON<string[]>('api_packs_ready', []).filter((id) => id !== pack.id),
      );
    } else if (pack.photos) {
      const removed = pack.photos as PackPhoto[];
      writeJSON(
        'photo_packs',
        readJSON<PackPhoto[]>('photo_packs', []).filter(
          (item) => !removed.some((photo) => photo.url?.default === item.url?.default),
        ),
      );
    }

    if (!installed.some((item) => item.type === 'photos' && item.name !== name)) {
      setRawSetting('backgroundType', getRawSetting('oldBackgroundType') || 'api');
      removeRawSetting('oldBackgroundType');
      removeRawSetting('photo_packs');
    }

    removeRawSetting('backgroundchange');
    clearQueuesOnSettingChange('packUninstall');
    return {};
  },
};

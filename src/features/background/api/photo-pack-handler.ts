import { setSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import type { PackHandler } from '@/features/marketplace/api/types';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';

export const photoPackHandler: PackHandler = {
  install: (pack) => {
    if (pack.api_enabled && pack.id) {
      const defaults = Object.fromEntries(
        (pack.settings_schema ?? []).map((field) => [field.key, String(field.default ?? '')]),
      );

      updateLibrary({ packSettings: { ...getLibrary().packSettings, [pack.id]: defaults } });

      if (!pack.requires_api_key) {
        void refreshAPIPackCache(pack.id);
      }
    }

    setSetting('background.type', 'photo_pack');
    return { refresh: requestNewBackground };
  },

  uninstall: (pack) => {
    if (pack.api_enabled && pack.id) {
      forgetAPIPack(pack.id);
    }

    return { refresh: requestNewBackground };
  },
};

import { getSetting, setSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { backgroundState } from '@/features/background/state';
import type { PackHandler } from '@/features/marketplace/api/types';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';

export const photoPackHandler: PackHandler = {
  install: (pack, { enabled }) => {
    if (pack.api_enabled && pack.id) {
      const defaults = Object.fromEntries(
        (pack.settings_schema ?? []).map((field) => [field.key, String(field.default ?? '')]),
      );

      updateLibrary({ packSettings: { ...getLibrary().packSettings, [pack.id]: defaults } });

      if (!pack.requires_api_key) {
        void refreshAPIPackCache(pack.id);
      }
    }

    if (!enabled || pack.requires_api_key) {
      return {};
    }

    const { waitingPack, favourite } = backgroundState.getState();
    const previousType = waitingPack?.previousType ?? getSetting('background.type');

    backgroundState.setState({ waitingPack: { id: packId(pack), previousType } });
    setSetting('background.type', 'photo_pack');

    return {
      show: requestNewBackground,
      waiting:
        getSetting('background.enabled') && !getSetting('app.offlineMode') && favourite === null,
    };
  },

  uninstall: (pack) => {
    if (pack.api_enabled && pack.id) {
      forgetAPIPack(pack.id);
    }

    const { waitingPack } = backgroundState.getState();

    if (waitingPack?.id === packId(pack)) {
      setSetting('background.type', waitingPack.previousType);
      backgroundState.setState({ waitingPack: null });
    }
  },
};

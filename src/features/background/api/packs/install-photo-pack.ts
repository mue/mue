import { getSetting, setSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/packs/pack-cache';
import { backgroundState } from '@/features/background/state';
import type { PackHandler } from '@/features/marketplace/api/install/types';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';

const SET_BY_MUE = ['categories', 'quality'];

export const photoPackHandler: PackHandler = {
  install: (pack, { enabled }) => {
    if (pack.api_enabled && pack.id) {
      const fields = (pack.settings_schema ?? []).filter(({ key }) => {
        return pack.api_provider !== 'mue' || !SET_BY_MUE.includes(key);
      });

      const defaults = Object.fromEntries(
        fields.map((field) => [field.key, String(field.default ?? '')]),
      );

      const { packSettings } = getLibrary();

      updateLibrary({
        packSettings: { ...packSettings, [pack.id]: { ...defaults, ...packSettings[pack.id] } },
      });
    }

    const fetching =
      pack.api_enabled && pack.id && !pack.requires_api_key ? refreshAPIPackCache(pack.id) : null;

    const showWhenFetched = () => {
      void fetching?.then((found) => {
        if (found) {
          requestNewBackground();
        }
      });
    };

    if (!enabled || pack.requires_api_key) {
      return {};
    }

    const { waitingPack, favourite } = backgroundState.getState();
    const previousType = waitingPack?.previousType ?? getSetting('background.type');

    backgroundState.setState({ waitingPack: { id: packId(pack), previousType } });
    setSetting('background.type', 'photo_pack');

    return {
      show: fetching ? showWhenFetched : requestNewBackground,
      waiting:
        getSetting('background.enabled') && !getSetting('app.offlineMode') && favourite === null,
    };
  },

  uninstall: (pack) => {
    const id = packId(pack);
    const { waitingPack, packCache } = backgroundState.getState();
    const waiting = waitingPack?.id === id ? waitingPack : null;
    const cached = packCache[id];

    if (cached) {
      forgetAPIPack(id);
    }

    if (waiting) {
      setSetting('background.type', waiting.previousType);
      backgroundState.setState({ waitingPack: null });
    }

    return () => {
      if (cached) {
        backgroundState.setState((state) => ({ packCache: { ...state.packCache, [id]: cached } }));
      }

      if (waiting && getSetting('background.type') === waiting.previousType) {
        backgroundState.setState({ waitingPack: waiting });
        setSetting('background.type', 'photo_pack');
      }
    };
  },
};

import { settingsStore, type Settings } from '@/lib/settings';
import { legacySettings, stringify } from '@/lib/settings/legacy';
import { buttonSettings, withoutNavbar } from '@/lib/settings/navbar';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import type { PackHandler } from '@/features/marketplace/api/types';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';

const refresh = () => {
  requestNewBackground();
  requestNewQuote();
};

export const settingsHandler: PackHandler = {
  install: (pack) => {
    const current = settingsStore.getState();

    updateLibrary({ presetBackup: getLibrary().presetBackup ?? current });
    const { navbar = {}, ...settings } = legacySettings(stringify(pack.settings ?? {}));
    const preset: Partial<Record<keyof Settings, object>> = {
      ...settings,
      ...buttonSettings(navbar),
    };

    settingsStore.replace(
      withoutNavbar({
        ...Object.fromEntries(
          Object.entries(current).map(([section, value]) => [
            section,
            { ...value, ...(preset[section as keyof Settings] ?? {}) },
          ]),
        ),
        ...(navbar.apps && { navbar: { apps: navbar.apps } }),
      }),
    );

    refresh();
    return {};
  },

  uninstall: () => {
    const { presetBackup } = getLibrary();

    if (presetBackup) {
      settingsStore.replace(withoutNavbar(presetBackup));
    }

    updateLibrary({ presetBackup: null });
    refresh();
  },
};

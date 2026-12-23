import { settingsStore } from '@/lib/settings';
import { legacySettings, stringify } from '@/lib/settings/legacy';
import { withNavbarLists } from '@/lib/settings/navbar-lists';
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
    const preset = legacySettings(stringify(pack.settings ?? {}));

    settingsStore.replace(
      withNavbarLists(
        Object.fromEntries(
          Object.entries(current).map(([section, value]) => [
            section,
            { ...value, ...(preset[section as keyof typeof preset] ?? {}) },
          ]),
        ),
      ),
    );

    refresh();
    return {};
  },

  uninstall: () => {
    const { presetBackup } = getLibrary();

    if (presetBackup) {
      settingsStore.replace(withNavbarLists(presetBackup));
    }

    updateLibrary({ presetBackup: null });
    refresh();
  },
};

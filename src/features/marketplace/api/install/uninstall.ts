import { t } from '@/lib/i18n';
import { undoToast } from '@/lib/undo-toast';

import { countUses } from '@/features/custom/api/packs';
import { getHandler } from '@/features/marketplace/api/install/handler-registry';
import type { Pack } from '@/features/marketplace/api/install/types';
import {
  findPack,
  getLibrary,
  packId,
  updateLibrary,
  type Library,
} from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import { postEvent } from '@/features/stats/api/stats';

const without = <T>(record: Record<string, T>, ids: string[]) => {
  return Object.fromEntries(Object.entries(record).filter(([id]) => !ids.includes(id)));
};

const only = <T>(record: Record<string, T>, ids: string[]) => {
  return Object.fromEntries(Object.entries(record).filter(([id]) => ids.includes(id)));
};

function putBack(packs: Pack[], before: Library) {
  const { installed, enabled, packSettings, uninstalled } = getLibrary();

  const present = new Map(installed.map((pack) => [packId(pack), pack]));
  const known = new Set(before.installed.map(packId));

  const missing = packs.filter((pack) => !present.has(packId(pack)));
  const ids = missing.map(packId);

  const ordered = before.installed.flatMap((pack) => {
    const current = missing.includes(pack) ? pack : present.get(packId(pack));

    return current ? [current] : [];
  });

  updateLibrary({
    installed: [...ordered, ...installed.filter((pack) => !known.has(packId(pack)))],
    enabled: { ...enabled, ...only(before.enabled, ids) },
    packSettings: { ...packSettings, ...only(before.packSettings, ids) },
    uninstalled: uninstalled.filter((id) => !ids.includes(id) || before.uninstalled.includes(id)),
  });

  return missing;
}

export function removePacks(packs: Pack[]) {
  const before = getLibrary();
  const ids = packs.map(packId);
  const marketplaceIds = packs.flatMap(({ id }) => (id ? [id] : []));

  updateLibrary({
    installed: before.installed.filter((pack) => !ids.includes(packId(pack))),
    enabled: without(before.enabled, ids),
    packSettings: without(before.packSettings, ids),
    uninstalled: [...new Set([...before.uninstalled, ...marketplaceIds])],
  });

  const setupsLast = [
    ...packs.filter(({ type }) => type !== 'settings'),
    ...packs.filter(({ type }) => type === 'settings'),
  ];

  const restorers = setupsLast.map((pack) => ({
    pack,
    restore: getHandler(pack.type)?.uninstall(pack),
  }));

  return () => {
    const restored = putBack(packs, before);

    for (const { pack, restore } of restorers.toReversed()) {
      if (restored.includes(pack)) {
        restore?.();
      }
    }
  };
}

export function uninstall(key: string) {
  const pack = findPack(key);

  return pack && removePacks([pack]);
}

export function uninstallWithUndo(pack: Pack) {
  const name = packTitle(pack);
  const uses = countUses([pack]);

  const message = uses
    ? t('toasts.uninstalled_with', { name, widgets: t('custom.uses', { count: uses }) })
    : t('toasts.uninstalled', { name });

  undoToast(message, removePacks([pack]));
}

export function uninstallAllWithUndo() {
  const { installed } = getLibrary();
  const count = installed.length;
  const uses = countUses(installed);

  const message = uses
    ? t('toasts.uninstalled_all_with', { count, widgets: t('custom.uses', { count: uses }) })
    : t('toasts.uninstalled_all', { count });

  undoToast(message, removePacks(installed));
  postEvent('marketplace', 'Uninstall all');
}

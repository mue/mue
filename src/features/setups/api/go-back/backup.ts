import { withDefaults } from '@mue/widget-kit/setup';

import { schema, type Settings } from '@/lib/settings';
import { withoutNavbar } from '@/lib/settings/upgrades/navbar';
import { withQuoteInfo } from '@/lib/settings/upgrades/quote-info';

import { packId, type Library } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import {
  restoreSnapshot,
  same,
  takeSnapshot,
  type Added,
  type SetupBackup,
} from '@/features/setups/api/go-back/snapshot';
import { merge, presetSections } from '@/features/setups/api/read/preset';

type Values = Record<string, unknown>;
type Sections = Record<string, Values>;

const isBackup = (backup: SetupBackup | Settings): backup is SetupBackup => 'before' in backup;

function restorePersonal(state: Settings, old: Settings, preset: Partial<Settings>): Settings {
  const current = state as unknown as Sections;
  const before = old as unknown as Sections;
  const { widgets: _, ...sections } = preset;

  const restored = Object.entries(sections as unknown as Sections).map(([section, values]) => {
    const set = withDefaults(schema[section as keyof Settings] as Values, values);

    const untouched = Object.keys(values).filter((key) => {
      return same(current[section]?.[key], set[key]);
    });

    return [
      section,
      {
        ...current[section],
        ...Object.fromEntries(untouched.map((key) => [key, before[section]?.[key]])),
      },
    ];
  });

  return { ...state, ...Object.fromEntries(restored) };
}

function restoreOldBackup(state: Settings, backup: Settings, pack: MarketplaceItem | undefined) {
  const old = merge(schema, withQuoteInfo(withoutNavbar(backup)) as Partial<Settings>);
  const preset = pack ? presetSections(pack) : {};
  const kept = new Set(state.widgets.items.map(({ id }) => id));
  const lost = old.widgets.items.filter(({ id }) => !kept.has(id));

  const added = (preset.widgets?.items ?? []).flatMap(({ id, settings }) => {
    return settings && !old.widgets.items.some((item) => item.id === id) ? [[id, settings]] : [];
  });

  const complete = {
    ...restorePersonal(state, old, preset),
    widgets: { ...state.widgets, items: [...state.widgets.items, ...lost] },
  };

  return restoreSnapshot(complete, takeSnapshot(old), {
    added: Object.fromEntries(added) as Added,
  });
}

export function restoreBackup(
  state: Settings,
  backup: SetupBackup | Settings,
  pack: MarketplaceItem | undefined,
) {
  return isBackup(backup)
    ? restoreSnapshot(state, backup.before, backup)
    : restoreOldBackup(state, backup, pack);
}

export const readBackup = (backup: SetupBackup | Settings | null) => {
  return backup && isBackup(backup) ? backup : null;
};

export function isInUse({ presetBackup, installed }: Library, id: string) {
  if (!presetBackup) {
    return false;
  }

  const backup = readBackup(presetBackup);
  const last = installed.findLast(({ type }) => type === 'settings');

  return backup ? backup.setup === id : last !== undefined && packId(last) === id;
}

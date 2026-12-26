import { createSetup, readSetup, withDefaults, type Setup } from '@mue/widget-kit/setup';

import { schema, type Settings } from '@/lib/settings';
import { stringify } from '@/lib/settings/upgrades/legacy/convert';
import { legacySettings } from '@/lib/settings/upgrades/legacy/settings';
import { buttonSettings, withoutNavbar } from '@/lib/settings/upgrades/navbar';
import { withoutAuthor, withQuoteInfo, type OldQuote } from '@/lib/settings/upgrades/quote-info';

import { packId, type Library } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import {
  restoreSnapshot,
  same,
  takeSnapshot,
  type Added,
  type SetupBackup,
} from '@/features/setups/api/apply/snapshot';
import { setupState } from '@/features/setups/api/apply/state';
import { cleanSetup } from '@/features/setups/api/read/clean';
import { setupDefinitions } from '@/features/setups/api/read/definitions';
import { isButton } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

type Values = Record<string, unknown>;
type Sections = Record<string, Values>;

function withPresetInfo(sections: Partial<Settings>): Partial<Settings> {
  const old = sections.quote as unknown as OldQuote | undefined;

  if (!old) {
    return sections;
  }

  const { authorDetails: enabled, authorImage: image, authorLink: link } = old;

  const info = Object.fromEntries(
    Object.entries({ enabled, image, link }).filter(([, value]) => value !== undefined),
  );

  return {
    ...sections,
    quote: withoutAuthor(old) as Settings['quote'],
    quoteInfo: info as unknown as Settings['quoteInfo'],
  };
}

function besideQuote(items: WidgetItem[]) {
  const infos = items.filter(({ type }) => type === 'quoteInfo');

  return items.flatMap((item) => {
    return infos.includes(item) ? [] : item.id === 'quote' ? [item, ...infos] : [item];
  });
}

function presetSections({ settings }: MarketplaceItem) {
  const { navbar = {}, ...sections } = legacySettings(stringify(settings ?? {}));
  const { refresh, maximise } = buttonSettings(navbar);

  return withPresetInfo({ ...sections, refresh, maximise } as Partial<Settings>);
}

const merge = (state: Settings, sections: Partial<Settings>) => {
  return withDefaults(
    state as unknown as Values,
    sections as unknown as Values,
  ) as unknown as Settings;
};

function presetItems(state: Settings, items: WidgetItem[] | undefined) {
  if (!items) {
    return state.widgets.items;
  }

  const buttons = state.widgets.items.filter(({ type }) => isButton(type));

  return besideQuote([...items.filter(({ type }) => type !== 'embed'), ...buttons]);
}

export function setupFromPreset(preset: MarketplaceItem, state: Settings): Setup {
  const { widgets, ...sections } = presetSections(preset);
  const merged = merge(state, sections);

  if (!merged.quote.enabled) {
    merged.quoteInfo = { ...merged.quoteInfo, enabled: false };
  }

  return createSetup(
    setupState({
      ...merged,
      widgets: { ...state.widgets, items: presetItems(state, widgets?.items) },
    }),
    setupDefinitions,
  );
}

export const setupOf = (pack: MarketplaceItem, state: Settings): Setup => {
  const setup = pack.setup
    ? readSetup(pack.setup, setupDefinitions).setup
    : setupFromPreset(pack, state);

  return cleanSetup(setup).value;
};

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

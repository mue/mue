import { createSetup, readSetup, withDefaults, type Setup } from '@mue/widget-kit/setup';

import type { Settings } from '@/lib/settings';
import { stringify } from '@/lib/settings/upgrades/legacy/convert';
import { legacySettings } from '@/lib/settings/upgrades/legacy/settings';
import { buttonSettings } from '@/lib/settings/upgrades/navbar';
import { withoutAuthor, type OldQuote } from '@/lib/settings/upgrades/quote-info';

import type { MarketplaceItem } from '@/features/marketplace/types';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanSetup } from '@/features/setups/api/read/clean';
import { setupState } from '@/features/setups/api/share/setup-state';
import { isButton } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

type Values = Record<string, unknown>;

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

export function presetSections({ settings }: MarketplaceItem) {
  const { navbar = {}, ...sections } = legacySettings(stringify(settings ?? {}));
  const { refresh, maximise } = buttonSettings(navbar);

  return withPresetInfo({ ...sections, refresh, maximise } as Partial<Settings>);
}

export const merge = (state: Settings, sections: Partial<Settings>) => {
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

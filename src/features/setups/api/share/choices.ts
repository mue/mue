import type { SetupContent, SetupState, StateWidget } from '@mue/widget-kit/setup';

import type { Settings } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { getLibrary, isPackEnabled, packId } from '@/features/marketplace/library';
import { describeContent } from '@/features/setups/api/describe/contents';
import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';

export function packsInUse({ background, quote }: Settings) {
  const types = [
    ...(background.enabled && background.type === 'photo_pack' ? ['photos'] : []),
    ...(quote.enabled && quote.type === 'quote_pack' ? ['quotes'] : []),
  ];

  return getLibrary()
    .installed.filter((pack) => {
      const shareable = pack.id && !pack.sideload && !pack.requires_api_key;

      return shareable && types.includes(pack.type) && isPackEnabled(pack);
    })
    .map(packId);
}

export const isPhotoPack = (id: string) => {
  return getLibrary().installed.some((pack) => packId(pack) === id && pack.type === 'photos');
};

const isOwnRecipe = ({ type, settings }: StateWidget) => {
  const pack = type === 'custom' ? findRecipePack(settings.recipe) : undefined;

  return type === 'custom' && (!pack?.id || pack.sideload === true);
};

const isBlank = ({ type, settings }: StateWidget) => {
  return type === 'message' && WIDGETS.message.startsEmpty?.(settings) === true;
};

export function withoutBlanks(state: SetupState): SetupState {
  const widgets = state.widgets
    .filter((widget) => !isBlank(widget))
    .map((widget) => ({ ...widget, items: widget.items?.filter((item) => !isBlank(item)) }));

  return { ...state, widgets };
}

export function withoutOwnRecipes(state: SetupState) {
  const members = state.widgets.flatMap((widget) => [widget, ...(widget.items ?? [])]);

  const widgets = state.widgets
    .filter((widget) => !isOwnRecipe(widget))
    .map((widget) => ({ ...widget, items: widget.items?.filter((item) => !isOwnRecipe(item)) }));

  return { state: { ...state, widgets }, kept: members.filter(isOwnRecipe).map(({ id }) => id) };
}

type Offer = { widget: string; ids: string[]; summary: string };

export function offersOf(found: SetupContent[], language: string): Offer[] {
  const byWidget = Map.groupBy(found, ({ widget }) => widget);

  return [...byWidget].flatMap(([widget, contents]) => {
    const summary = contents
      .filter(({ type, path }) => !(path in (WIDGETS[type as WidgetType].choices ?? {})))
      .flatMap(({ value }) => describeContent(value, language))
      .join(', ');

    return summary ? [{ widget, ids: contents.map(({ id }) => id), summary }] : [];
  });
}

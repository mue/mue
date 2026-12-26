import { recipeDefinition } from '@mue/widget-kit/recipe';
import type { Definitions, WidgetDefinition } from '@mue/widget-kit/setup';

import { schema } from '@/lib/settings/schema';
import { FORMER_SETTINGS } from '@/lib/settings/upgrades/former';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { customSettings } from '@/features/custom/settings';
import { pickLook } from '@/features/setups/api/format/look';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { WIDGET_TYPES, WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';

const definitionOf = (type: WidgetType): WidgetDefinition => {
  const { defaults, sharing, choices, lists } = WIDGETS[type];

  return { defaults, sharing, choices, lists };
};

function customDefinition({ recipe }: Record<string, unknown>): WidgetDefinition {
  const known = recipeDefinition(recipeOf(findRecipePack(recipe)));
  const { name, card, zoom, font, colour, surface, css } = customSettings;

  return {
    ...known,
    defaults: { ...known.defaults, name, card, zoom, font, colour, surface, css },
    sharing: {
      ...known.sharing,
      name: 'content',
      card: 'look',
      zoom: 'look',
      ...appearanceSharing,
    },
    choices: { ...known.choices, card: ['auto', 'glass', 'plain'], ...appearanceChoices },
  };
}

const quote = definitionOf('quote');
const quoteInfo = definitionOf('quoteInfo');

const quoteDefinition: WidgetDefinition = {
  ...quote,
  defaults: { ...quote.defaults, authorDetails: true, authorImage: true, authorLink: true },
  sharing: { ...quote.sharing, authorDetails: 'look', authorImage: 'look', authorLink: 'look' },
};

const quoteInfoDefinition: WidgetDefinition = {
  ...quoteInfo,
  defaults: { ...quoteInfo.defaults, quote: 0 },
  sharing: { ...quoteInfo.sharing, quote: 'look' },
};

type FormerType = keyof typeof FORMER_SETTINGS;

function withFormer(type: FormerType, choices: WidgetDefinition['choices'] = {}): WidgetDefinition {
  const former = FORMER_SETTINGS[type];
  const current = definitionOf(type);

  return {
    ...current,
    defaults: { ...current.defaults, ...former },
    sharing: {
      ...current.sharing,
      ...Object.fromEntries(Object.keys(former).map((key) => [key, 'look' as const])),
    },
    choices: { ...current.choices, ...choices },
  };
}

const without = <T>(values: Record<string, T>, keys: string[]) => {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !keys.includes(key)));
};

const search = definitionOf('search');
const searchEngine = ['engine', 'customUrl'];

const searchDefinition: WidgetDefinition = {
  ...search,
  defaults: without(search.defaults, searchEngine),
  sharing: without(search.sharing, searchEngine),
};

const dateFormats = ['DMY', 'MDY', 'YMD'];

const { photo } = schema.widgets.controls;

export const setupDefinitions: Definitions = {
  look: pickLook(schema),
  controls: { photo: [photo.anchor, photo.x, photo.y] },
  widgets: {
    ...Object.fromEntries(WIDGET_TYPES.map((type) => [type, definitionOf(type)])),
    time: withFormer('time'),
    date: withFormer('date', { shortFormat: dateFormats, longFormat: dateFormats }),
    weather: withFormer('weather', {
      type: ['basic', 'standard', 'expanded', 'compact', 'sentence', 'custom'],
    }),
    quicklinks: withFormer('quicklinks'),
    search: searchDefinition,
    quote: quoteDefinition,
    quoteInfo: quoteInfoDefinition,
    custom: customDefinition,
  },
};

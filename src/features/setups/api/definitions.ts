import type { Definitions, WidgetDefinition } from '@mue/widget-kit/setup';

import { schema } from '@/lib/settings/schema';

import { pickLook } from '@/features/setups/api/look';
import { WIDGET_TYPES, WIDGETS, type WidgetType } from '@/features/widgets/definitions';

const definitionOf = (type: WidgetType): WidgetDefinition => {
  const { defaults, sharing, choices, lists } = WIDGETS[type];

  return { defaults, sharing, choices, lists };
};

const { photo } = schema.widgets.controls;

export const setupDefinitions: Definitions = {
  look: pickLook(schema),
  controls: { photo: [photo.anchor, photo.x, photo.y] },
  widgets: Object.fromEntries(WIDGET_TYPES.map((type) => [type, definitionOf(type)])),
};

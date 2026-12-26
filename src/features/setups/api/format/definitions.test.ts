import { checkDefinitions } from '@mue/widget-kit/setup';
import { expect, it } from 'vitest';

import { schema } from '@/lib/settings/schema';

import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { WIDGET_TYPES } from '@/features/widgets/registry/registry';
import { VIEWS } from '@/features/widgets/registry/views';

it('says for every setting whether it can be shared', () => {
  expect(checkDefinitions(setupDefinitions)).toEqual([]);
});

it('has a view for every widget and a section of settings for each', () => {
  expect(Object.keys(VIEWS)).toEqual(WIDGET_TYPES);
  expect(Object.keys(schema)).toEqual(expect.arrayContaining(WIDGET_TYPES));
});

it('keeps the order and places of the first widgets', () => {
  const places = schema.widgets.items.map(({ id, position }) => {
    return position ? `${id} ${position.anchor} ${position.x} ${position.y}` : id;
  });

  expect(places).toEqual([
    'search top-left 16 16',
    'greeting',
    'time',
    'quicklinks',
    'quote',
    'quoteInfo',
    'date',
    'message',
    'weather bottom-right 16 16',
    'notes top-right 16 80',
    'todo top-left 16 80',
    'countdown left 16 0',
    'pomodoro bottom 0 16',
    'news right 16 0',
    'maximise top-right 118 16',
    'refresh top-right 67 16',
    'settingsButton top-right 16 16',
    'photoArrows bottom-right 16 16',
  ]);
});

it('keeps the defaults that links people have already shared leave out', () => {
  const { look, controls, widgets } = setupDefinitions;
  const defaults = Object.fromEntries(
    Object.entries(widgets).map(([type, definition]) => {
      return [type, (typeof definition === 'function' ? definition({}) : definition).defaults];
    }),
  );

  expect({ look, controls, widgets: defaults }).toMatchSnapshot();
});

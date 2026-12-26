import type { Recipe } from '@mue/widget-kit/recipe';
import { createSetup, findContent } from '@mue/widget-kit/setup';
import { expect, it, vi } from 'vitest';

import { schema, type Settings } from '@/lib/settings';

import { setupState } from '@/features/setups/api/share/setup-state';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { WIDGETS } from '@/features/widgets/registry/registry';

const recipe: Recipe = {
  v: 1,
  options: [{ key: 'question', type: 'text', label: 'Question' }],
  saved: { focus: { type: 'text' } },
  view: { input: 'focus', label: '{options.question}' },
};

const known = vi.hoisted(() => ({ pack: undefined as unknown }));

vi.mock('@/features/custom/api/packs', () => ({ findRecipePack: () => known.pack }));

const state: Settings = {
  ...schema,
  widgets: {
    ...schema.widgets,
    items: [
      {
        id: 'custom-1',
        type: 'custom',
        position: null,
        column: 'center',
        width: null,
        height: null,
        settings: {
          ...WIDGETS.custom.defaults,
          recipe: 'focus',
          options: { question: 'What now?' },
          saved: { focus: { value: 'my secret plan' } },
        },
      },
    ] as unknown as Settings['widgets']['items'],
  },
};

it.each([
  ['a recipe that is here', { id: 'focus', type: 'widget', recipe }],
  ['a recipe that is not here', undefined],
])('never shares what people saved, with %s', (_, pack) => {
  known.pack = pack;

  const shared = setupState(state);
  const content = findContent(shared, setupDefinitions);
  const setup = createSetup(shared, setupDefinitions, { content: content.map(({ id }) => id) });

  expect(JSON.stringify(setup)).toContain('focus');
  expect(JSON.stringify(setup)).not.toContain('secret');
  expect(JSON.stringify(content)).not.toContain('secret');
});

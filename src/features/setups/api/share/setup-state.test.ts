import { createSetup, readSetup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { fillPage, start, state, study } from '@/features/setups/api/fixtures/page';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { setupState } from '@/features/setups/api/share/setup-state';

beforeEach(fillPage);

describe('sharing', () => {
  it('never lets anything private out, whatever is ticked', () => {
    setSetting('search.engine', 'custom');
    setSetting('search.customUrl', 'https://secret.example/?q=');
    setSetting('notes.enabled', true);
    setSetting('todo.enabled', true);
    setSetting('weather.enabled', true);

    const everything = state().widgets.items.flatMap(({ id, type }) => {
      return Object.keys(state()[type]).map((key) => `${id}:${key}`);
    });

    const setup = createSetup(setupState(state()), setupDefinitions, { content: everything });

    expect(JSON.stringify(setup)).not.toMatch(/Ada|1990|"fr"|color: red|Paris|secret/);
  });

  it('looks the same after a round trip', () => {
    start(study);
    const setup = createSetup(setupState(state()), setupDefinitions);

    resetStorage();
    start(readSetup(setup, setupDefinitions).setup, 'copy');

    const again = createSetup(setupState(state()), setupDefinitions);

    expect(again).toEqual(setup);
  });
});

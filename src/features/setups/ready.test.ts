import { readSetup } from '@mue/widget-kit/setup';
import { describe, expect, it } from 'vitest';

import { schema } from '@/lib/settings';

import { applySetup } from '@/features/setups/api/apply';
import { cleanSetup } from '@/features/setups/api/clean';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { sitesIn } from '@/features/setups/api/sites';
import { MARKETPLACE_WIDGETS, READY_NAMES, READY_SETUPS } from '@/features/setups/ready';

describe.each(READY_NAMES)('the look %s', (name) => {
  const setup = READY_SETUPS[name];

  it('uses only things that exist', () => {
    const { setup: read, dropped } = readSetup(setup, setupDefinitions);

    expect(dropped).toEqual([]);
    expect(read.widgets).toHaveLength(setup.widgets!.length);
    expect(cleanSetup(setup).lost).toBe(false);
  });

  it('asks no other site for anything and only names our own marketplace widgets', () => {
    expect(sitesIn(setup.widgets!)).toEqual([]);

    const recipes = setup.widgets!.flatMap(({ settings }) => settings?.recipe ?? []);
    const known: string[] = Object.values(MARKETPLACE_WIDGETS);

    expect(recipes.filter((id) => !known.includes(String(id)))).toEqual([]);
  });

  it('keeps the settings button and what people wrote', () => {
    const mine = { ...schema, notes: { ...schema.notes, enabled: true, text: 'My note' } };
    const { state } = applySetup(mine, setup);

    expect(state.widgets.items.some(({ id }) => id === 'settingsButton')).toBe(true);
    expect(state.notes.text).toBe('My note');
  });
});

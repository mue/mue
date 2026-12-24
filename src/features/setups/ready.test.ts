import { readOptions, sitesOf } from '@mue/widget-kit/recipe';
import { readSetup } from '@mue/widget-kit/setup';
import { describe, expect, it } from 'vitest';

import { schema } from '@/lib/settings';

import { bundledPacks } from '@/features/custom/api/bundled';
import { recipeOf } from '@/features/custom/api/recipe';
import { applySetup } from '@/features/setups/api/apply';
import { cleanSetup } from '@/features/setups/api/clean';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { sitesIn } from '@/features/setups/api/sites';
import { READY_NAMES, READY_SETUPS } from '@/features/setups/ready';

describe.each(READY_NAMES)('the look %s', (name) => {
  const setup = READY_SETUPS[name];

  it('uses only things that exist', () => {
    const { setup: read, dropped } = readSetup(setup, setupDefinitions);

    expect(dropped).toEqual([]);
    expect(read.widgets).toHaveLength(setup.widgets!.length);
    expect(cleanSetup(setup).lost).toBe(false);
  });

  it('asks no other site for anything and needs no download', () => {
    expect(sitesIn(setup.widgets!)).toEqual([]);

    const recipes = setup.widgets!.flatMap(({ settings }) => settings?.recipe ?? []);
    const known = bundledPacks().map(({ id }) => id);

    expect(recipes.filter((id) => !known.includes(String(id)))).toEqual([]);
  });

  it('keeps the settings button and what people wrote', () => {
    const mine = { ...schema, notes: { ...schema.notes, enabled: true, text: 'My note' } };
    const { state } = applySetup(mine, setup);

    expect(state.widgets.items.some(({ id }) => id === 'settingsButton')).toBe(true);
    expect(state.notes.text).toBe('My note');
  });
});

it.each(bundledPacks().map((pack) => [pack.id, pack] as const))(
  '%s is a valid recipe',
  (_, pack) => {
    const recipe = recipeOf(pack);

    expect(recipe).not.toBeNull();
    expect(sitesOf(recipe!)).toEqual([]);
    expect(Object.values(readOptions(recipe!, {})).every(Boolean)).toBe(true);
  },
);

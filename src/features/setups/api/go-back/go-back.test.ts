import type { Setup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';

import { addRecipe } from '@/features/custom/api/packs';
import { install } from '@/features/marketplace/api/install/install';
import { removePacks, uninstall } from '@/features/marketplace/api/install/uninstall';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { fillPage, pack, shown, start, state, study } from '@/features/setups/api/fixtures/page';
import { leaveSetup } from '@/features/setups/api/go-back/go-back';
import { addWidget } from '@/features/widgets/api/items/add';
import { placeAll } from '@/features/widgets/api/items/change';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';

beforeEach(fillPage);

describe('going back', () => {
  it('restores the look and layout and keeps what was written since', () => {
    setSetting('app.theme', 'light');
    placeAll({ time: { anchor: 'top', x: 1, y: 2 } });
    const items = state().widgets.items;
    const before = shown();

    start(study);
    setSetting('notes.text', 'written since');
    setSetting('greeting.name', 'Grace');
    uninstall('study');

    expect(getSetting('app.theme')).toBe('light');
    expect(getSetting('time.zoom')).toBe(100);
    expect(shown()).toEqual(before);
    expect(state().widgets.items).toEqual(items);
    expect(getSetting('notes.text')).toBe('written since');
    expect(getSetting('greeting.name')).toBe('Grace');
    expect(getLibrary()).toMatchObject({ presetBackup: null, installed: [] });
  });

  it('keeps a widget the setup added once something was written in it, but hidden', () => {
    start(study);
    const added = state().widgets.items.find(({ type }) => type === 'countdown' && true)!;

    setSetting('countdown.name', 'My exams', added.id);
    uninstall('study');

    expect(shown()).not.toContain(added.id);
    expect(getSetting('countdown.name', added.id)).toBe('My exams');
  });

  it('keeps widgets added since, wherever they are', () => {
    start(study);
    const clock = duplicateWidget('time')!;

    uninstall('study');
    expect(shown()).toContain(clock);
  });

  it('goes back from the message to the setup used before it', () => {
    start({ v: 1, look: { theme: 'light' } }, 'first');
    const undo = start(study);

    undo();
    expect(getSetting('app.theme')).toBe('light');
    expect(getLibrary().installed.map(({ id }) => id)).toEqual(['first']);

    uninstall('first');
    expect(getSetting('app.theme')).toBe('auto');
  });

  it('goes back to before the first setup from the Library', () => {
    start({ v: 1, look: { theme: 'light' } }, 'first');
    start(study);
    uninstall('first');
    expect(getSetting('app.theme')).toBe('dark');

    uninstall('study');
    expect(getSetting('app.theme')).toBe('auto');
  });

  it('can be undone, but not over a change made since', () => {
    start(study);
    const undo = uninstall('study');

    setSetting('background.blur', 7);
    undo?.();
    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('background.blur')).toBe(7);
  });

  it('turns the photo packs back on that a setup turned off', () => {
    const photos = (id: string) => ({ id, name: id, type: 'photos', photos: [] });

    updateLibrary({ installed: [photos('mine')], enabled: { mine: true } });
    startSetup(pack({ v: 1, packs: ['theirs'] }), { v: 1, packs: ['theirs'] }, [photos('theirs')]);
    expect(getLibrary().enabled).toMatchObject({ mine: false, theirs: true });

    uninstall('study');
    expect(getLibrary().enabled).toMatchObject({ mine: true });
  });
});

describe('things added after using a setup', () => {
  const photos = (id: string) => ({ id, name: id, type: 'photos', photos: [] });
  const withPhotos: Setup = { v: 1, packs: ['theirs'] };

  it('takes the packs of the setup away again, and puts them back with undo', () => {
    updateLibrary({ installed: [photos('mine')], enabled: { mine: true } });
    startSetup(pack(withPhotos), withPhotos, [photos('theirs')]);

    const ids = () => getLibrary().installed.map(({ id }) => id);
    const undo = uninstall('study');

    expect(ids()).toEqual(['mine']);
    undo?.();
    expect(ids().toSorted()).toEqual(['mine', 'study', 'theirs']);
    expect(getLibrary().enabled).toMatchObject({ mine: false, theirs: true });
  });

  it('takes the packs away from the message too, but not a pack I added since', () => {
    const undo = startSetup(pack(withPhotos), withPhotos, [photos('theirs')]);

    install('photos', photos('later'));
    undo();
    expect(getLibrary().installed.map(({ id }) => id)).toEqual(['later']);
  });

  it('keeps showing notes I turned on since', () => {
    start({ v: 1, widgets: [{ type: 'time', place: 'center' }] });
    expect(shown()).not.toContain('notes');
    addWidget('notes');
    uninstall('study');
    expect(shown()).toContain('notes');
    expect(shown()).toContain('greeting');
  });

  it('keeps showing what I added between two setups', () => {
    start({ v: 1, widgets: [{ type: 'time', place: 'center' }] }, 'first');
    addWidget('notes');
    const copy = duplicateWidget('notes')!;

    start({ v: 1, widgets: [{ type: 'time', place: ['top', 0, 0] }] });
    expect(shown()).not.toContain(copy);

    uninstall('study');
    expect(shown()).toEqual(expect.arrayContaining(['notes', copy, 'greeting']));
  });

  it('puts a setup back after removing everything, whatever was added after it', () => {
    start(study);
    const recipe = { id: 'cats', name: 'Cats', type: 'widget', recipe: { v: 1, view: {} } };

    install('widget', recipe);
    addRecipe('cats');
    const before = state();
    const undo = removePacks(getLibrary().installed);

    expect(getSetting('app.theme')).toBe('auto');
    undo();
    expect(state()).toEqual(before);
    expect(getLibrary().presetBackup).not.toBeNull();
  });

  it('can be left from the page that shows after a crash', () => {
    start(study);
    leaveSetup();
    expect(getSetting('app.theme')).toBe('auto');
    expect(getLibrary().presetBackup).toBeNull();
  });
});

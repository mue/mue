import { createSetup, readSetup, type Setup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting, settingsStore, type Settings } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { addRecipe } from '@/features/custom/api/packs';
import { install } from '@/features/marketplace/api/install/install';
import { removePacks, uninstall } from '@/features/marketplace/api/install/uninstall';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { leaveSetup, startSetup } from '@/features/setups/api/apply/start-setup';
import { setupState } from '@/features/setups/api/apply/state';
import { setupDefinitions } from '@/features/setups/api/read/definitions';
import presets from '@/features/setups/api/read/fixtures/presets.json';
import { setupFromPreset, setupOf } from '@/features/setups/api/read/preset';
import { addWidget } from '@/features/widgets/api/items/add';
import { placeAll } from '@/features/widgets/api/items/change';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { findWidget, isShown } from '@/features/widgets/api/items/read';

const state = () => settingsStore.getState();

const shown = () => {
  return state()
    .widgets.items.filter((item) => isShown(state(), item))
    .map(({ id }) => id);
};

const pack = (setup: Setup, id = 'study'): MarketplaceItem => {
  return { id, name: id, type: 'settings', setup };
};

const start = (setup: Setup, id?: string) => startSetup(pack(setup, id), setup, []);

const study: Setup = {
  v: 1,
  look: { theme: 'dark', background: { type: 'colour', colour: '#112233', blur: 4 } },
  widgets: [
    { type: 'time', place: ['bottom-left', 20, 30], settings: { zoom: 150 } },
    {
      type: 'group',
      place: ['right', 24, 0],
      items: [
        { type: 'countdown', settings: { name: 'Exams', date: '2027-05-10' } },
        { type: 'notes', width: 320 },
      ],
    },
  ],
};

beforeEach(() => {
  resetStorage();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}'))),
  );

  setSetting('greeting.name', 'Ada');
  setSetting('greeting.birthday.date', '1990-01-01');
  setSetting('app.language', 'fr');
  setSetting('app.customCss', 'body { color: red }');
  setSetting('weather.location', { name: 'Paris' });
  setSetting('notes.text', 'secret note');
  setSetting('todo.items', [{ value: 'secret todo', done: false }]);
});

const personal = ({ app, greeting, notes, todo, weather, quicklinks }: Settings) => [
  app.language,
  app.customCss,
  greeting.name,
  greeting.birthday,
  notes.text,
  todo.items,
  weather.location,
  quicklinks.links,
];

describe('using a setup', () => {
  it('changes the look and layout and keeps everything written', () => {
    const before = personal(state());

    start(study);

    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('background.colour')).toBe('#112233');
    expect(getSetting('time.zoom')).toBe(150);
    expect(findWidget('time')?.position).toEqual({ anchor: 'bottom-left', x: 20, y: 30 });
    expect(personal(state())).toEqual(before);

    const group = state().widgets.items.find(({ type }) => type === 'group')!;

    expect(findWidget('notes')).toMatchObject({ column: group.id, width: 320, position: null });
    expect(getSetting('notes.enabled')).toBe(true);
    expect(getSetting('greeting.enabled')).toBe(false);
  });

  it('never overwrites a countdown of mine with one from the setup', () => {
    setSetting('countdown.enabled', true);
    setSetting('countdown.name', 'Wedding');
    start(study);

    const added = state().widgets.items.find(({ settings }) => settings?.name === 'Exams')!;

    expect(shown()).toContain(added.id);
    expect(shown()).not.toContain('countdown');
    expect(getSetting('countdown.name')).toBe('Wedding');
  });

  it('hides extra copies it has no place for and never deletes them', () => {
    setSetting('notes.enabled', true);
    const copy = duplicateWidget('notes')!;

    setSetting('notes.text', 'second note', copy);
    start(study);

    expect(shown()).not.toContain(copy);
    expect(getSetting('notes.text', copy)).toBe('second note');
    expect(addWidget('notes')).toBe(copy);
    expect(shown()).toContain(copy);
  });

  it('keeps the settings button, so there is always a way back', () => {
    start({ v: 1, widgets: [{ type: 'time', place: 'center' }] });
    expect(shown()).toEqual(['time', 'settingsButton']);
  });

  it('leaves the layout alone when the setup only has a look', () => {
    const { items } = state().widgets;

    start({ v: 1, look: { theme: 'light' } });
    expect(state().widgets.items).toEqual(items);
  });

  it('brings hostile values back to something the page can show', () => {
    const { setup } = readSetup(
      {
        v: 1,
        widgets: [
          { type: 'time', place: 'center', settings: { zoom: 1e9, type: 'boom' } },
          { type: 'time', settings: { type: 'world', cities: [{ zone: 'No/Where' }] } },
          { type: 'quicklinks', settings: { links: [{ url: 'javascript:alert(1)', name: 'x' }] } },
          { type: 'constructor' },
          { type: 'notes', settings: { text: 'injected' } },
          { type: 'greeting', settings: { name: 'dingus' } },
        ],
      },
      setupDefinitions,
    );

    start(setup);
    expect(getSetting('time.zoom')).toBe(400);
    expect(getSetting('notes.text')).toBe('secret note');
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(JSON.stringify(state())).not.toMatch(/javascript:|No\/Where|boom|injected|dingus/);
  });
});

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

describe('presets from 7.x', () => {
  it.each(Object.entries(presets))('takes only the look and layout of %s', (_, preset) => {
    const item = preset as unknown as MarketplaceItem;
    const before = personal(state());

    startSetup(item, setupOf(item, state()), []);
    expect(personal(state())).toEqual(before);
    expect(JSON.stringify(state())).not.toMatch(/dingus|1970|Recife|imgur/);
  });

  it('keeps settings the preset does not mention', () => {
    setSetting('app.textShadow', 'old');
    const setup = setupFromPreset(
      { name: 'Dark', type: 'settings', settings: { theme: 'dark', zoomClock: '150' } },
      state(),
    );

    start(setup);
    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('app.textShadow')).toBe('old');
    expect(getSetting('time.zoom')).toBe(150);
    expect(shown()).toContain('greeting');
  });

  it('gives back what a preset installed before this version took', () => {
    const item = {
      name: 'Old',
      type: 'settings',
      settings: { theme: 'dark', greetingName: 'dingus', notes: '', order: '["time"]' },
    };

    const copy = duplicateWidget('notes')!;
    const backup = state();

    updateLibrary({ installed: [item], presetBackup: backup });
    settingsStore.setState({
      app: { ...backup.app, theme: 'dark' },
      greeting: { ...backup.greeting, name: 'dingus' },
      notes: { ...backup.notes, text: 'written since' },
      widgets: { ...backup.widgets, items: backup.widgets.items.filter(({ id }) => id !== copy) },
    });

    uninstall('Old');
    expect(getSetting('app.theme')).toBe('auto');
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(getSetting('notes.text')).toBe('written since');
    expect(findWidget(copy)).toBeDefined();
  });
});

describe('sharing', () => {
  it('never lets anything private out, whatever is ticked', () => {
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

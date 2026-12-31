import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const remote = () => fakeBrowser.storage.sync.get(null);
const settle = async () => {
  await vi.advanceTimersByTimeAsync(2500);
  await vi.advanceTimersByTimeAsync(0);
};

let refuse = false;
let refusing = false;

async function start(local: Record<string, unknown> = {}, synced: Record<string, unknown> = {}) {
  await fakeBrowser.storage.local.set(local);
  await fakeBrowser.storage.sync.set(synced);
  refusing = refuse;
  vi.resetModules();

  const settings = await import('@/lib/settings');
  const { initSettings } = await import('@/lib/settings/init');
  const { startSync } = await import('@/lib/settings/sync/start-sync');

  await initSettings();
  await startSync();

  return settings;
}

beforeEach(() => {
  vi.useFakeTimers();
  fakeBrowser.reset();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const LONG = 'A long note. '.repeat(700);

const note = (id: string, text: string) => ({ id, text, pinned: false });

type Started = Awaited<ReturnType<typeof start>>;

const asking = async () => {
  const { syncState } = await import('@/lib/settings/sync/state');

  return syncState.getState().join === 'asking';
};

async function choose(choice: 'local' | 'remote') {
  const { chooseSettings } = await import('@/lib/settings/sync/state');

  chooseSettings(choice);
  await settle();
}

async function turnOn(device: Started) {
  device.setSetting('app.sync', true);
  await settle();
}

const noteTexts = ({ getSetting }: Started) => {
  return [getSetting('notes.text'), ...getSetting('notes.others').map(({ text }) => text)]
    .filter(Boolean)
    .toSorted();
};

const size = (values: Record<string, unknown>) => {
  return Object.entries(values).reduce((total, [key, value]) => {
    return total + new Blob([key, JSON.stringify(value)]).size;
  }, 0);
};

function limitSync() {
  const { sync } = fakeBrowser.storage;
  const set = sync.set.bind(sync);

  return vi.spyOn(sync, 'set').mockImplementation(async (values) => {
    if (refusing) {
      throw new Error('MAX_WRITE_OPERATIONS_PER_MINUTE');
    }

    if (Object.entries(values).some(([key, value]) => size({ [key]: value }) > 8192)) {
      throw new Error('QUOTA_BYTES_PER_ITEM quota exceeded');
    }

    if (size({ ...(await sync.get(null)), ...values }) > 102_400) {
      throw new Error('QUOTA_BYTES quota exceeded');
    }

    return set(values);
  });
}

const devices = new Map<string, Record<string, unknown>>();

let current: string | null = null;

async function leave() {
  if (current) {
    await settle();
    devices.set(current, await fakeBrowser.storage.local.get(null));
  }
}

async function switchTo(name: string, synced?: Record<string, unknown>) {
  await leave();

  const shared = synced ?? (await remote());

  refusing = false;
  fakeBrowser.reset();
  current = name;

  const settings = await start(devices.get(name) ?? { 'settings:app': { sync: true } }, shared);

  await settle();
  return settings;
}

beforeEach(() => {
  devices.clear();
  current = null;
  refuse = false;
  refusing = false;
});

describe('settings sync', () => {
  it('does nothing until it is turned on', async () => {
    const settings = await start();

    settings.setSetting('app.theme', 'light');
    await settle();
    expect(await remote()).toEqual({});
  });

  it('uploads this device when nothing has been synced yet, skipping local-only settings', async () => {
    const settings = await start({ 'settings:time': { zoom: 120 } });

    settings.setSetting('app.sync', true);
    await settle();

    const synced = await remote();

    expect(synced['sync:time.zoom']).toBe(120);
    expect(synced).not.toHaveProperty(['sync:app.sync']);
  });

  it('keeps its own colours when a beta without themes has synced', async () => {
    const palette = { background: '#101820', text: '#ffffff', accent: '#88ccff' };

    const settings = await start(
      { 'settings:app': { theme: 'custom', palette } },
      { 'sync:app.theme': 'light', 'sync:app.tabName': 'Home' },
    );

    await turnOn(settings);
    await choose('remote');

    expect(settings.getSetting('app.tabName')).toBe('Home');
    expect(settings.getSetting('app.theme')).toBe('light');
    expect(settings.getSetting('app.palette')).toEqual(palette);
  });

  it('adopts settings synced from another device when turned on', async () => {
    const settings = await start(
      { 'settings:app': { theme: 'dark' } },
      { 'sync:app.theme': 'light' },
    );

    await turnOn(settings);
    await choose('remote');
    expect(settings.getSetting('app.theme')).toBe('light');
    expect((await remote())['sync:app.theme']).toBe('light');
  });

  it('sends local changes and receives remote ones without echoing them back', async () => {
    const settings = await start(
      { 'settings:app': { sync: true, theme: 'dark' } },
      { 'sync:app.theme': 'dark' },
    );

    await settle();
    const set = vi.spyOn(fakeBrowser.storage.sync, 'set');

    settings.setSetting('app.theme', 'light');
    await settle();
    expect((await remote())['sync:app.theme']).toBe('light');

    set.mockClear();
    await fakeBrowser.storage.sync.set({ 'sync:app.theme': 'dark' });
    await settle();
    expect(settings.getSetting('app.theme')).toBe('dark');
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('does not wipe other devices when this one is reset', async () => {
    const settings = await start(
      { 'settings:app': { sync: true, theme: 'dark' } },
      { 'sync:app.theme': 'dark' },
    );

    await settle();
    settings.resetSection('app');
    await settle();
    expect((await remote())['sync:app.theme']).toBe('dark');
  });
});

describe('what a person wrote', () => {
  it('keeps a note that is too long for one synced item after a new tab', async () => {
    limitSync();
    const first = await switchTo('a');

    first.setSetting('notes.text', 'Note one');
    await settle();
    first.setSetting('notes.others', [note('', 'Note one'), note('m1', LONG)]);
    first.setSetting('notes.id', 'm2');
    first.setSetting('notes.text', 'Note three');
    await settle();

    expect(noteTexts(await switchTo('a'))).toEqual([LONG, 'Note one', 'Note three']);
    expect(noteTexts(await switchTo('b'))).toEqual([LONG, 'Note one', 'Note three']);
  });

  it('keeps changes that were never sent because the tab closed', async () => {
    const first = await switchTo('a');

    first.setSetting('app.tabName', 'Before');
    first.setSetting('notes.text', 'Before');
    await settle();
    first.setSetting('app.tabName', 'After');
    first.setSetting('notes.text', 'After');
    await vi.advanceTimersByTimeAsync(300);

    const local = await fakeBrowser.storage.local.get(null);
    const synced = await remote();

    fakeBrowser.reset();
    vi.clearAllTimers();
    current = null;
    devices.set('a', local);

    const again = await switchTo('a', synced);

    expect(again.getSetting('app.tabName')).toBe('After');
    expect(again.getSetting('notes.text')).toBe('After');
    expect((await switchTo('b')).getSetting('app.tabName')).toBe('After');
  });

  it('keeps changes the browser refused to sync, and sends them later', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    limitSync();
    const first = await switchTo('a');

    first.setSetting('notes.text', 'Before');
    first.setSetting('app.customCss', 'a {}');
    await settle();

    refuse = true;
    refusing = true;

    first.setSetting('notes.text', 'After');
    first.setSetting('app.customCss', 'b {}');
    first.setSetting('app.tabName', 'After');

    const again = await switchTo('a');

    expect(again.getSetting('notes.text')).toBe('After');
    expect(again.getSetting('app.customCss')).toBe('b {}');
    expect(again.getSetting('app.tabName')).toBe('After');

    refuse = false;

    const other = await switchTo('a').then(() => switchTo('b'));

    expect(other.getSetting('notes.text')).toBe('After');
    expect(other.getSetting('app.customCss')).toBe('b {}');
  });

  it.each([
    ['todo.items', [{ id: '1', value: LONG, done: false }]],
    ['quicklinks.links', [{ key: '1', name: 'A', url: 'https://a.test', iconData: LONG }]],
    ['message.messages', [LONG, 'Short']],
    [
      'background.exclude',
      Array.from({ length: 200 }, (_, i) => `https://p.test/${i}/${'x'.repeat(40)}`),
    ],
    ['app.customCss', LONG],
    ['quote.custom', [{ quote: LONG, author: 'Me' }]],
  ] as const)('keeps a %s that is too big for one item', async (path, value) => {
    limitSync();
    const first = await switchTo('a');

    first.setSetting(path, [] as never);
    await settle();
    first.setSetting(path, value as never);

    expect((await switchTo('a')).getSetting(path)).toEqual(value);
    expect((await switchTo('b')).getSetting(path)).toEqual(value);
  });
});

describe('two devices', () => {
  it('keeps a setting that was never sent when another device sends its own', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    limitSync();

    refuse = true;
    const a = await switchTo('a');

    a.setSetting('app.tabName', 'Mine');
    await leave();
    vi.clearAllTimers();
    current = null;
    refuse = false;
    expect((await switchTo('a', { 'sync:app.tabName': 'Theirs' })).getSetting('app.tabName')).toBe(
      'Mine',
    );
  });

  it('keeps notes, to-dos and links written on both', async () => {
    const a = await switchTo('a');

    a.setSetting('notes.text', 'From A');
    a.setSetting('todo.items', [{ id: 'a', value: 'Milk', done: false }]);

    const offline = await remote();
    const b = await switchTo('b', offline);

    b.setSetting('notes.text', 'From B');
    b.setSetting('todo.items', [{ id: 'b', value: 'Eggs', done: false }]);

    const again = await switchTo('a');

    expect(noteTexts(again)).toEqual(['From A', 'From B']);
    expect(again.getSetting('todo.items').map(({ value }) => value)).toEqual(
      expect.arrayContaining(['Milk', 'Eggs']),
    );

    const last = await switchTo('b');

    expect(noteTexts(last)).toEqual(['From A', 'From B']);
    expect(last.getSetting('notes.text')).toBe('From B');
  });

  it('keeps a change the browser overwrote with one from another device', async () => {
    const first = await switchTo('a');

    first.setSetting('notes.others', [note('m1', 'Shared')]);

    const shared = await remote().then(async () => {
      await leave();
      return remote();
    });

    const a = await switchTo('a');

    a.setSetting('notes.others', [note('m1', 'Shared'), note('m2', 'Only A')]);
    await leave();

    const b = await switchTo('b', shared);

    b.setSetting('notes.others', [note('m1', 'Shared'), note('m3', 'Only B')]);
    await leave();

    expect(noteTexts(await switchTo('a'))).toEqual(['Only A', 'Only B', 'Shared']);
    expect(noteTexts(await switchTo('b'))).toEqual(['Only A', 'Only B', 'Shared']);
  });

  it('deletes a note everywhere, unless it was changed somewhere else', async () => {
    const a = await switchTo('a');

    a.setSetting('notes.others', [note('m1', 'One'), note('m2', 'Two')]);

    const b = await switchTo('b');

    expect(noteTexts(b)).toEqual(['One', 'Two']);
    b.setSetting('notes.others', [note('m1', 'One')]);
    b.setSetting('notes.id', '');
    b.setSetting('notes.text', '');
    expect(noteTexts(await switchTo('a'))).toEqual(['One']);

    const before = await remote();
    const edited = await switchTo('a');

    edited.setSetting('notes.others', []);
    edited.setSetting('notes.id', 'm1');
    edited.setSetting('notes.text', 'One, longer');
    await leave();

    const after = await remote();
    const deleting = await switchTo('b', before);

    deleting.setSetting('notes.others', []);
    deleting.setSetting('notes.id', '');
    deleting.setSetting('notes.text', '');
    await vi.advanceTimersByTimeAsync(300);

    const local = await fakeBrowser.storage.local.get(null);

    vi.clearAllTimers();
    current = null;
    devices.set('b', local);
    expect(noteTexts(await switchTo('b', after))).toEqual(['One, longer']);
  });

  it('keeps both versions of a note changed on both, and settles', async () => {
    const a = await switchTo('a');

    a.setSetting('notes.text', 'Start');
    await leave();

    const shared = await remote();
    const b = await switchTo('b');

    b.setSetting('notes.text', 'Changed on B');
    await leave();

    const fromB = await remote();
    const again = await switchTo('a', shared);

    again.setSetting('notes.text', 'Edited on A');
    await leave();
    expect(noteTexts(await switchTo('a', fromB))).toEqual(['Changed on B', 'Edited on A']);
    expect(noteTexts(await switchTo('b'))).toEqual(['Changed on B', 'Edited on A']);

    const settled = await switchTo('a').then(remote);

    await switchTo('b');
    expect(await switchTo('a').then(remote)).toEqual(settled);
  });

  it('never reads a value that only half arrived', async () => {
    const a = await switchTo('a');

    a.setSetting('notes.text', LONG);
    await leave();

    const synced = await remote();
    const part = Object.keys(synced).find((key) => key.startsWith('doc:notes#'))!;
    const { [part]: missing, ...half } = synced;

    const b = await switchTo('b', half);

    expect(b.getSetting('notes.text')).toBe('');
    await fakeBrowser.storage.sync.set({ [part]: missing });
    await settle();
    expect(b.getSetting('notes.text')).toBe(LONG);
  });

  it('keeps notes in copies of a widget changed on both', async () => {
    const copy = (id: string, text: string) => ({
      id,
      type: 'notes' as const,
      position: null,
      width: null,
      height: null,
      settings: { id: '', text, pinned: false, others: [] },
    });

    const a = await switchTo('a');
    const items = a.getSetting('widgets.items');

    a.setSetting('widgets.items', [...items, copy('notes-1', 'Start')]);
    await leave();

    const shared = await remote();
    const b = await switchTo('b');

    b.setSetting('notes.text', 'B', 'notes-1');
    await leave();

    const fromB = await remote();
    const again = await switchTo('a', shared);

    again.setSetting('notes.text', 'A', 'notes-1');
    await leave();

    const merged = await switchTo('a', fromB);

    expect(merged.getSetting('notes.text', 'notes-1')).toBe('A');
    expect(merged.getSetting('notes.others', 'notes-1').map(({ text }) => text)).toEqual(['B']);
  });
});

describe('data synced by earlier 8.0 versions', () => {
  it('is read, moved to the new format and never beats a longer local list', async () => {
    limitSync();

    devices.set('a', {
      'settings:app': { sync: true },
      'settings:notes': {
        id: 'm2',
        text: 'Three',
        others: [note('', 'One'), note('m1', LONG)],
      },
    });

    const synced = {
      'sync:notes.id': 'm2',
      'sync:notes.text': 'Three',
      'sync:notes.pinned': false,
      'sync:notes.others': [note('', 'One')],
      'sync:todo.items': [{ id: '1', value: 'Milk', done: false }],
      'sync:app.customCss': 'a {}',
      'sync:app.theme': 'light',
    };

    const a = await switchTo('a', synced);

    expect(noteTexts(a)).toEqual([LONG, 'One', 'Three']);
    expect(a.getSetting('todo.items')).toEqual(synced['sync:todo.items']);
    expect(a.getSetting('app.customCss')).toBe('a {}');
    expect(a.getSetting('app.theme')).toBe('light');
    expect(await remote()).not.toHaveProperty(['sync:notes.others']);
    expect(noteTexts(await switchTo('b'))).toEqual([LONG, 'One', 'Three']);
  });

  it('does not bring back a deleted note each time an older version syncs again', async () => {
    const old = { 'sync:notes.others': [note('m1', 'Old')] };
    const a = await switchTo('a', old);

    a.setSetting('notes.others', []);
    a.setSetting('notes.id', '');
    a.setSetting('notes.text', '');
    await leave();

    expect(noteTexts(await switchTo('a', { ...(await remote()), ...old }))).toEqual([]);
  });
});

describe('something too big to sync', () => {
  it('stays on this device, is named, and does not hold up the rest', async () => {
    limitSync();
    const a = await switchTo('a');

    a.setSetting('notes.text', 'x'.repeat(110_000));
    a.setSetting('todo.items', [{ id: '1', value: 'Milk', done: false }]);
    await settle();

    const { syncState } = await import('@/lib/settings/sync/state');

    expect(syncState.getState().unsent).toEqual({ notes: 'size' });
    expect((await switchTo('a')).getSetting('notes.text')).toHaveLength(110_000);
    expect((await switchTo('b')).getSetting('todo.items')).toHaveLength(1);

    const again = await switchTo('a');

    again.setSetting('notes.text', 'Short');
    expect((await switchTo('b')).getSetting('notes.text')).toBe('Short');
  });

  it('counts bytes the way browsers do', async () => {
    limitSync();
    const a = await switchTo('a');
    const text = '日本語 <b> "quoted" 😀\n'.repeat(900);

    a.setSetting('notes.text', text);
    expect((await switchTo('b')).getSetting('notes.text')).toBe(text);
  });
});

it('keeps notes and settings apart after syncing is turned off, then joins without losing any', async () => {
  const a = await switchTo('a');

  a.setSetting('notes.others', [note('m1', 'Shared')]);
  await settle();
  a.setSetting('app.sync', false);
  a.setSetting('notes.others', [note('m2', 'Local')]);
  a.setSetting('notes.id', '');
  a.setSetting('notes.text', '');
  await settle();
  a.setSetting('app.sync', true);
  await settle();
  await choose('remote');

  expect(noteTexts(a)).toEqual(['Local', 'Shared']);
});

const texts = (items: { value: string }[]) => items.map(({ value }) => value).toSorted();

async function useJoining(
  name: string,
  sections: Record<string, object>,
  synced?: object,
  choice: 'local' | 'remote' | null = 'remote',
) {
  devices.set(
    name,
    Object.fromEntries(
      Object.entries({ app: {}, ...sections }).map(([section, value]) => {
        return [`settings:${section}`, value];
      }),
    ),
  );

  const device = await switchTo(name, synced as Record<string, unknown> | undefined);

  await turnOn(device);

  if (choice && (await asking())) {
    await choose(choice);
  }

  return device;
}

async function useApart(
  setup: (device: Started) => void,
  onA: (device: Started) => void,
  onB: (device: Started) => void,
) {
  setup(await switchTo('a'));
  await switchTo('b');
  await leave();

  const shared = await remote();

  onA(await switchTo('a', shared));
  await leave();
  onB(await switchTo('b', shared));
  await leave();

  const a = await switchTo('a');
  const fromA = a;

  await leave();
  return { a: fromA, b: await switchTo('b') };
}

async function useUnsent(section: string, onA: (device: Started) => void, onB: object) {
  await switchTo('a');
  await switchTo('b');
  onA(await switchTo('a'));
  await leave();

  const local = devices.get('b')!;
  const key = `settings:${section}`;

  devices.set('b', { ...local, [key]: { ...(local[key] as object), ...onB } });
  return switchTo('b');
}

const link = (key: string, url: string) => ({ key, name: 'Mue', url });

const item = (id: string, type: string, column?: string, settings: object | null = null) => ({
  id,
  type: type as 'group',
  position: null,
  width: null,
  height: null,
  column,
  settings: settings as Record<string, unknown> | null,
});

describe('joining a device that is already set up', () => {
  it('can put its own settings on a device that never changed anything', async () => {
    await switchTo('a');

    const b = await useJoining(
      'b',
      { app: { tabName: 'Work' }, time: { zoom: 150 }, todo: { enabled: true } },
      undefined,
      'local',
    );

    expect(b.getSetting('time.zoom')).toBe(150);
    expect(b.getSetting('todo.enabled')).toBe(true);

    const a = await switchTo('a');

    expect(a.getSetting('app.tabName')).toBe('Work');
    expect(a.getSetting('time.zoom')).toBe(150);
  });

  it('keeps what was written when the synced value was never chosen', async () => {
    const b = await useJoining(
      'b',
      { greeting: { name: 'Sam' } },
      { 'sync:greeting.name': '', 'sync:app.theme': 'light' },
    );

    expect(b.getSetting('greeting.name')).toBe('Sam');
    expect(b.getSetting('app.theme')).toBe('light');
  });

  it('does not put its own text colour over the synced theme', async () => {
    const b = await useJoining(
      'b',
      { app: { widgetColour: '#ff0000' } },
      { 'sync:app.theme': 'light' },
    );

    expect(b.getSetting('app.widgetColour')).toBe('');
  });

  it('keeps to-dos that share a numbered id or are part of each other', async () => {
    const a = await switchTo('a');

    a.setSetting('todo.items', [{ id: 'item-0', value: 'Oat milk', done: false }]);
    a.setSetting('notes.text', 'Ring the milkman');

    const b = await useJoining('b', {
      todo: { items: [{ id: 'item-0', value: 'milk', done: false }] },
      notes: { text: 'milk' },
    });

    expect(texts(b.getSetting('todo.items'))).toEqual(['Oat milk', 'milk']);
    expect(noteTexts(b)).toEqual(['Ring the milkman', 'milk']);
    expect(new Set(b.getSetting('todo.items').map(({ id }) => id)).size).toBe(2);
  });

  it('has one of a link that both added', async () => {
    const a = await switchTo('a');

    a.setSetting('quicklinks.links', [link('a1', 'https://muetab.com')]);

    const b = await useJoining('b', {
      quicklinks: { links: [link('b1', 'https://muetab.com'), link('b2', 'https://muetab.com')] },
    });

    expect(b.getSetting('quicklinks.links').map(({ key }) => key)).toHaveLength(2);

    const settled = await switchTo('a').then(remote);

    await switchTo('b');
    expect(await switchTo('a').then(remote)).toEqual(settled);
  });

  it('keeps imports whole and above the rules', async () => {
    const font = '@import url(https://fonts.test/css?family=A:wght@400;700);';
    const a = await switchTo('a');

    a.setSetting('app.customCss', `${font}\n\n.a { top: 0; }`);

    const b = await useJoining('b', { app: { customCss: '.c { top: 0; }' } });
    const css = b.getSetting('app.customCss');

    expect(css.startsWith(font)).toBe(true);
    expect(css).toContain('.c {');
  });

  it('keeps each rule of custom CSS once', async () => {
    const a = await switchTo('a');

    a.setSetting('app.customCss', '.a {\n  top: 0;\n}\n\n.b {\n  top: 1px;\n}');

    const b = await useJoining('b', {
      app: { customCss: '.a {\n  top: 0;\n}\n\n.c {\n  top: 2px;\n}' },
    });

    const css = b.getSetting('app.customCss');

    expect(css.match(/\.a \{/g)).toHaveLength(1);
    expect(css).toContain('.b {');
    expect(css).toContain('.c {');
  });
});

describe('changes made apart', () => {
  const css = (a: string, b: string) => `.a {\n  color: ${a};\n}\n\n.b {\n  color: ${b};\n}`;

  it('merges custom CSS by rule', async () => {
    const { a, b } = await useApart(
      (device) => device.setSetting('app.customCss', css('red', 'red')),
      (device) => device.setSetting('app.customCss', css('blue', 'red')),
      (device) => device.setSetting('app.customCss', css('red', 'green')),
    );

    for (const device of [a, b]) {
      const merged = device.getSetting('app.customCss');

      expect(merged.match(/color: \w+/g)?.toSorted()).toEqual(['color: blue', 'color: green']);
    }

    expect(a.getSetting('app.customCss')).toBe(b.getSetting('app.customCss'));
  });

  it('keeps the CSS of one widget that was never sent', async () => {
    const b = await useUnsent('time', (device) => device.setSetting('time.css', '.a { top: 0; }'), {
      css: '.b { top: 0; }',
    });

    expect(b.getSetting('time.css')).toContain('.a {');
    expect(b.getSetting('time.css')).toContain('.b {');
  });

  it('keeps a greeting that was never sent beside one from another device', async () => {
    const empty = { morning: '', afternoon: '', evening: '', night: '' };

    const b = await useUnsent(
      'greeting',
      (device) => device.setSetting('greeting.messages', { ...empty, morning: 'Hi' }),
      { messages: { ...empty, night: 'Bye' } },
    );

    expect(b.getSetting('greeting.messages')).toEqual({ ...empty, morning: 'Hi', night: 'Bye' });
  });

  it('keeps what a custom widget remembered on both', async () => {
    const custom = (saved: object) =>
      item('custom-1', 'custom', undefined, { recipe: 'habit', options: {}, saved });

    const add = (device: Started, saved: object) => {
      const others = device.getSetting('widgets.items').filter(({ id }) => id !== 'custom-1');

      device.setSetting('widgets.items', [...others, custom(saved)]);
    };

    const { b } = await useApart(
      (device) => add(device, { days: ['Mon'] }),
      (device) => add(device, { days: ['Mon', 'Tue'] }),
      (device) => add(device, { days: ['Mon'], note: 'Run' }),
    );

    const widget = b.getSetting('widgets.items').find(({ id }) => id === 'custom-1');

    expect(widget?.settings?.saved).toEqual({ days: ['Mon', 'Tue'], note: 'Run' });
  });

  it('keeps a widget on the page when its group was removed elsewhere', async () => {
    const without = (device: Started, ...ids: string[]) => {
      return device.getSetting('widgets.items').filter(({ id }) => !ids.includes(id));
    };

    const { b } = await useApart(
      (device) => {
        device.setSetting('widgets.items', [
          ...device.getSetting('widgets.items'),
          item('group-1', 'group', undefined, {}),
        ]);
      },
      (device) => device.setSetting('widgets.items', without(device, 'group-1')),
      (device) => {
        device.setSetting('widgets.items', [
          ...without(device),
          item('notes-1', 'notes', 'group-1', {}),
        ]);
      },
    );

    const notes = b.getSetting('widgets.items').find(({ id }) => id === 'notes-1');

    expect(notes?.column).toBeUndefined();
  });

  it('does not bring back a deleted note when the browser replaces the deletion', async () => {
    const { a, b } = await useApart(
      (device) => device.setSetting('notes.others', [note('m1', 'Kept'), note('m2', 'Gone')]),
      (device) => device.setSetting('notes.others', [note('m1', 'Kept'), note('m3', 'New')]),
      (device) => {
        device.setSetting('notes.others', [
          note('m1', 'Kept'),
          note('m2', 'Gone'),
          note('m4', 'B'),
        ]);
      },
    );

    expect(noteTexts(a)).toEqual(['B', 'Kept', 'New']);
    expect(noteTexts(b)).toEqual(['B', 'Kept', 'New']);
  });
});

describe('the author settings an earlier 8.0 synced', () => {
  it('can be changed again', async () => {
    const a = await switchTo('a', { 'sync:quote.authorDetails': false });

    expect(a.getSetting('quoteInfo.enabled')).toBe(false);
    a.setSetting('quoteInfo.enabled', true);
    expect((await switchTo('b')).getSetting('quoteInfo.enabled')).toBe(true);
  });
});

describe('asking which settings to use', () => {
  const written = (device: Started, from: string) => {
    device.setSetting('app.tabName', `${from} tab`);
    device.setSetting('notes.text', `${from} note`);
    device.setSetting('todo.items', [{ id: from, value: from, done: false }]);
    device.setSetting('quicklinks.links', [link(from, `https://${from}.test`)]);
    device.setSetting('app.customCss', `.${from} { top: 0; }`);
  };

  const mine = {
    app: { tabName: 'B tab', theme: 'dark', customCss: '.B { top: 0; }' },
    time: { zoom: 150 },
    greeting: { name: 'Sam' },
    notes: { text: 'B note' },
    todo: { items: [{ id: 'B', value: 'B', done: false }] },
    quicklinks: { links: [link('B', 'https://B.test')] },
  };

  async function setUpOthers() {
    const a = await switchTo('a');

    written(a, 'A');
    a.setSetting('app.animations', false);
  }

  const expectBothKept = (device: Started) => {
    expect(noteTexts(device)).toEqual(['A note', 'B note']);
    expect(texts(device.getSetting('todo.items'))).toEqual(['A', 'B']);
    expect(device.getSetting('quicklinks.links')).toHaveLength(2);
    expect(device.getSetting('app.customCss')).toContain('.A {');
    expect(device.getSetting('app.customCss')).toContain('.B {');
    expect(device.getSetting('greeting.name')).toBe('Sam');
  };

  it('neither sends nor takes anything before the answer, after a reload too', async () => {
    await setUpOthers();

    const b = await useJoining('b', mine, undefined, null);
    const before = await remote();

    expect(await asking()).toBe(true);

    b.setSetting('app.toastDuration', 1000);
    await fakeBrowser.storage.sync.set({ 'sync:app.widgetSize': 120 });
    await settle();

    const again = await switchTo('b');

    expect(await asking()).toBe(true);
    expect(again.getSetting('app.tabName')).toBe('B tab');
    expect(again.getSetting('app.widgetSize')).toBe(100);
    expect(again.getSetting('notes.text')).toBe('B note');
    expect(await remote()).toEqual({ ...before, 'sync:app.widgetSize': 120 });
  });

  it('matches the others with synced settings and keeps what was written on both', async () => {
    await setUpOthers();

    const b = await useJoining('b', mine, undefined, 'remote');

    expect(await asking()).toBe(false);
    expect(b.getSetting('app.tabName')).toBe('A tab');
    expect(b.getSetting('app.animations')).toBe(false);
    expect(b.getSetting('app.theme')).toBe('auto');
    expect(b.getSetting('time.zoom')).toBe(100);
    expectBothKept(b);

    const a = await switchTo('a');

    expect(a.getSetting('app.tabName')).toBe('A tab');
    expect(a.getSetting('app.theme')).toBe('auto');
    expect(a.getSetting('time.zoom')).toBe(100);
    expectBothKept(a);
  });

  it("changes the others with this device's settings and keeps what was written on both", async () => {
    await setUpOthers();

    const b = await useJoining('b', mine, undefined, 'local');

    expect(b.getSetting('app.tabName')).toBe('B tab');
    expect(b.getSetting('app.animations')).toBe(true);
    expectBothKept(b);

    const a = await switchTo('a');

    expect(a.getSetting('app.tabName')).toBe('B tab');
    expect(a.getSetting('app.animations')).toBe(true);
    expect(a.getSetting('app.theme')).toBe('dark');
    expect(a.getSetting('time.zoom')).toBe(150);
    expectBothKept(a);
  });

  it('changes nothing on either side when cancelled', async () => {
    await setUpOthers();

    const b = await useJoining('b', mine, undefined, null);
    const before = await remote();

    b.setSetting('app.sync', false);
    await settle();

    expect(await asking()).toBe(false);
    expect(b.getSetting('app.tabName')).toBe('B tab');
    expect(noteTexts(b)).toEqual(['B note']);
    expect(texts(b.getSetting('todo.items'))).toEqual(['B']);
    expect(await remote()).toEqual(before);

    await turnOn(b);
    expect(await asking()).toBe(true);
  });

  it('does not ask when nothing differs', async () => {
    await setUpOthers();

    const synced = await switchTo('b').then(async (b) => {
      b.setSetting('app.sync', false);
      await settle();
      await turnOn(b);
      return asking();
    });

    expect(synced).toBe(false);
  });

  it('asks when synced settings arrive after sync was turned on', async () => {
    await setUpOthers();
    await leave();

    const later = await remote();
    const b = await useJoining('b', { greeting: { name: 'Sam' } }, {}, null);

    expect(await asking()).toBe(false);

    await fakeBrowser.storage.sync.set(later);
    await settle();

    expect(await asking()).toBe(true);
    expect(b.getSetting('app.tabName')).toBe('');
    await choose('remote');
    expect(b.getSetting('app.tabName')).toBe('A tab');
    expect(b.getSetting('greeting.name')).toBe('Sam');
  });

  it('does not ask a device that has had sync on for a while', async () => {
    const a = await useJoining('a', {}, {}, null);

    await vi.advanceTimersByTimeAsync(11 * 60_000);
    await fakeBrowser.storage.sync.set({ 'sync:app.tabName': 'Theirs' });
    await settle();

    expect(await asking()).toBe(false);
    expect(a.getSetting('app.tabName')).toBe('Theirs');
  });
});

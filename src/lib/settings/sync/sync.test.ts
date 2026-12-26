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

async function use(name: string, synced?: Record<string, unknown>) {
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

    settings.setSetting('app.sync', true);
    await settle();

    expect(settings.getSetting('app.tabName')).toBe('Home');
    expect(settings.getSetting('app.theme')).toBe('light');
    expect(settings.getSetting('app.palette')).toEqual(palette);
  });

  it('adopts settings synced from another device when turned on', async () => {
    const settings = await start(
      { 'settings:app': { theme: 'dark' } },
      { 'sync:app.theme': 'light' },
    );

    settings.setSetting('app.sync', true);
    await settle();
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
    const first = await use('a');

    first.setSetting('notes.text', 'Note one');
    await settle();
    first.setSetting('notes.others', [note('', 'Note one'), note('m1', LONG)]);
    first.setSetting('notes.id', 'm2');
    first.setSetting('notes.text', 'Note three');
    await settle();

    expect(noteTexts(await use('a'))).toEqual([LONG, 'Note one', 'Note three']);
    expect(noteTexts(await use('b'))).toEqual([LONG, 'Note one', 'Note three']);
  });

  it('keeps changes that were never sent because the tab closed', async () => {
    const first = await use('a');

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

    const again = await use('a', synced);

    expect(again.getSetting('app.tabName')).toBe('After');
    expect(again.getSetting('notes.text')).toBe('After');
    expect((await use('b')).getSetting('app.tabName')).toBe('After');
  });

  it('keeps changes the browser refused to sync, and sends them later', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    limitSync();
    const first = await use('a');

    first.setSetting('notes.text', 'Before');
    first.setSetting('app.customCss', 'a {}');
    await settle();

    refuse = true;
    refusing = true;

    first.setSetting('notes.text', 'After');
    first.setSetting('app.customCss', 'b {}');
    first.setSetting('app.tabName', 'After');

    const again = await use('a');

    expect(again.getSetting('notes.text')).toBe('After');
    expect(again.getSetting('app.customCss')).toBe('b {}');
    expect(again.getSetting('app.tabName')).toBe('After');

    refuse = false;

    const other = await use('a').then(() => use('b'));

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
    const first = await use('a');

    first.setSetting(path, [] as never);
    await settle();
    first.setSetting(path, value as never);

    expect((await use('a')).getSetting(path)).toEqual(value);
    expect((await use('b')).getSetting(path)).toEqual(value);
  });
});

describe('two devices', () => {
  it('keeps a setting that was never sent when another device sends its own', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    limitSync();

    refuse = true;
    const a = await use('a');

    a.setSetting('app.tabName', 'Mine');
    await leave();
    vi.clearAllTimers();
    current = null;
    refuse = false;
    expect((await use('a', { 'sync:app.tabName': 'Theirs' })).getSetting('app.tabName')).toBe(
      'Mine',
    );
  });

  it('keeps notes, to-dos and links written on both', async () => {
    const a = await use('a');

    a.setSetting('notes.text', 'From A');
    a.setSetting('todo.items', [{ id: 'a', value: 'Milk', done: false }]);

    const offline = await remote();
    const b = await use('b', offline);

    b.setSetting('notes.text', 'From B');
    b.setSetting('todo.items', [{ id: 'b', value: 'Eggs', done: false }]);

    const again = await use('a');

    expect(noteTexts(again)).toEqual(['From A', 'From B']);
    expect(again.getSetting('todo.items').map(({ value }) => value)).toEqual(
      expect.arrayContaining(['Milk', 'Eggs']),
    );

    const last = await use('b');

    expect(noteTexts(last)).toEqual(['From A', 'From B']);
    expect(last.getSetting('notes.text')).toBe('From B');
  });

  it('keeps a change the browser overwrote with one from another device', async () => {
    const first = await use('a');

    first.setSetting('notes.others', [note('m1', 'Shared')]);

    const shared = await remote().then(async () => {
      await leave();
      return remote();
    });

    const a = await use('a');

    a.setSetting('notes.others', [note('m1', 'Shared'), note('m2', 'Only A')]);
    await leave();

    const b = await use('b', shared);

    b.setSetting('notes.others', [note('m1', 'Shared'), note('m3', 'Only B')]);
    await leave();

    expect(noteTexts(await use('a'))).toEqual(['Only A', 'Only B', 'Shared']);
    expect(noteTexts(await use('b'))).toEqual(['Only A', 'Only B', 'Shared']);
  });

  it('deletes a note everywhere, unless it was changed somewhere else', async () => {
    const a = await use('a');

    a.setSetting('notes.others', [note('m1', 'One'), note('m2', 'Two')]);

    const b = await use('b');

    expect(noteTexts(b)).toEqual(['One', 'Two']);
    b.setSetting('notes.others', [note('m1', 'One')]);
    b.setSetting('notes.id', '');
    b.setSetting('notes.text', '');
    expect(noteTexts(await use('a'))).toEqual(['One']);

    const before = await remote();
    const edited = await use('a');

    edited.setSetting('notes.others', []);
    edited.setSetting('notes.id', 'm1');
    edited.setSetting('notes.text', 'One, longer');
    await leave();

    const after = await remote();
    const deleting = await use('b', before);

    deleting.setSetting('notes.others', []);
    deleting.setSetting('notes.id', '');
    deleting.setSetting('notes.text', '');
    await vi.advanceTimersByTimeAsync(300);

    const local = await fakeBrowser.storage.local.get(null);

    vi.clearAllTimers();
    current = null;
    devices.set('b', local);
    expect(noteTexts(await use('b', after))).toEqual(['One, longer']);
  });

  it('keeps both versions of a note changed on both, and settles', async () => {
    const a = await use('a');

    a.setSetting('notes.text', 'Start');
    await leave();

    const shared = await remote();
    const b = await use('b');

    b.setSetting('notes.text', 'Changed on B');
    await leave();

    const fromB = await remote();
    const again = await use('a', shared);

    again.setSetting('notes.text', 'Edited on A');
    await leave();
    expect(noteTexts(await use('a', fromB))).toEqual(['Changed on B', 'Edited on A']);
    expect(noteTexts(await use('b'))).toEqual(['Changed on B', 'Edited on A']);

    const settled = await use('a').then(remote);

    await use('b');
    expect(await use('a').then(remote)).toEqual(settled);
  });

  it('never reads a value that only half arrived', async () => {
    const a = await use('a');

    a.setSetting('notes.text', LONG);
    await leave();

    const synced = await remote();
    const part = Object.keys(synced).find((key) => key.startsWith('doc:notes#'))!;
    const { [part]: missing, ...half } = synced;

    const b = await use('b', half);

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

    const a = await use('a');
    const items = a.getSetting('widgets.items');

    a.setSetting('widgets.items', [...items, copy('notes-1', 'Start')]);
    await leave();

    const shared = await remote();
    const b = await use('b');

    b.setSetting('notes.text', 'B', 'notes-1');
    await leave();

    const fromB = await remote();
    const again = await use('a', shared);

    again.setSetting('notes.text', 'A', 'notes-1');
    await leave();

    const merged = await use('a', fromB);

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

    const a = await use('a', synced);

    expect(noteTexts(a)).toEqual([LONG, 'One', 'Three']);
    expect(a.getSetting('todo.items')).toEqual(synced['sync:todo.items']);
    expect(a.getSetting('app.customCss')).toBe('a {}');
    expect(a.getSetting('app.theme')).toBe('light');
    expect(await remote()).not.toHaveProperty(['sync:notes.others']);
    expect(noteTexts(await use('b'))).toEqual([LONG, 'One', 'Three']);
  });

  it('does not bring back a deleted note each time an older version syncs again', async () => {
    const old = { 'sync:notes.others': [note('m1', 'Old')] };
    const a = await use('a', old);

    a.setSetting('notes.others', []);
    a.setSetting('notes.id', '');
    a.setSetting('notes.text', '');
    await leave();

    expect(noteTexts(await use('a', { ...(await remote()), ...old }))).toEqual([]);
  });
});

describe('something too big to sync', () => {
  it('stays on this device, is named, and does not hold up the rest', async () => {
    limitSync();
    const a = await use('a');

    a.setSetting('notes.text', 'x'.repeat(110_000));
    a.setSetting('todo.items', [{ id: '1', value: 'Milk', done: false }]);
    await settle();

    const { syncState } = await import('@/lib/settings/sync/state');

    expect(syncState.getState().unsent).toEqual({ notes: 'size' });
    expect((await use('a')).getSetting('notes.text')).toHaveLength(110_000);
    expect((await use('b')).getSetting('todo.items')).toHaveLength(1);

    const again = await use('a');

    again.setSetting('notes.text', 'Short');
    expect((await use('b')).getSetting('notes.text')).toBe('Short');
  });

  it('counts bytes the way browsers do', async () => {
    limitSync();
    const a = await use('a');
    const text = '日本語 <b> "quoted" 😀\n'.repeat(900);

    a.setSetting('notes.text', text);
    expect((await use('b')).getSetting('notes.text')).toBe(text);
  });
});

it('keeps notes and settings apart after syncing is turned off, then joins without losing any', async () => {
  const a = await use('a');

  a.setSetting('notes.others', [note('m1', 'Shared')]);
  await settle();
  a.setSetting('app.sync', false);
  a.setSetting('notes.others', [note('m2', 'Local')]);
  a.setSetting('notes.id', '');
  a.setSetting('notes.text', '');
  await settle();
  a.setSetting('app.sync', true);
  await settle();

  expect(noteTexts(a)).toEqual(['Local', 'Shared']);
});

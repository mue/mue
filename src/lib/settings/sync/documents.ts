import { read, schema, type Settings } from '@/lib/settings';
import { mergeLists, mergeText, notesIn, withNotes, type Prefer } from '@/lib/settings/sync/merge';

type Sides = { base: unknown; local: unknown; remote: unknown };

export type Document = {
  name: string;
  settings: string[];
  empty: unknown;
  read: (state: object) => unknown;
  write: (state: Settings, value: unknown) => Settings;
  merge: (sides: Sides, prefer: Prefer) => unknown;
};

export const settingKeys = Object.entries(schema).flatMap(([section, fields]) => {
  return Object.keys(fields).map((field) => `${section}.${field}`);
});

export function writeSetting(state: Settings, key: string, value: unknown) {
  const [section, field] = key.split('.') as [keyof Settings, string];

  return { ...state, [section]: { ...state[section], [field]: value } } as Settings;
}

const readNotes = (state: object) => notesIn(read(state, 'notes') as Record<string, unknown>);

const notes: Document = {
  name: 'notes',
  settings: ['notes.id', 'notes.text', 'notes.pinned', 'notes.others'],
  empty: [],
  read: readNotes,
  write: (state, value) => {
    const notes = withNotes(state.notes, value as Record<string, unknown>[]);

    return { ...state, notes: notes as Settings['notes'] };
  },
  merge: (sides, prefer) => {
    return notesIn({
      text: '',
      others: mergeLists('notes.others', sides as Parameters<typeof mergeLists>[1], prefer),
    });
  },
};

const setting = (name: string, merge: Document['merge']): Document => ({
  name,
  settings: [name],
  empty: read(schema, name),
  read: (state) => read(state, name),
  write: (state, value) => writeSetting(state, name, value),
  merge,
});

const lists = settingKeys
  .filter((key) => Array.isArray(read(schema, key)) && !notes.settings.includes(key))
  .map((key) => {
    return setting(key, (sides, prefer) => {
      return mergeLists(key, sides as Parameters<typeof mergeLists>[1], prefer);
    });
  });

const customCss = setting('app.customCss', (sides) => {
  return mergeText(sides as Parameters<typeof mergeText>[0]);
});

export const documents: Document[] = [notes, customCss, ...lists];

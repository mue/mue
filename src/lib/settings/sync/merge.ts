import { read, schema } from '@/lib/settings';
import { importsFirst, rulesOf } from '@/lib/settings/sync/css';
import { hash } from '@/utils/values/hash';
import { same, stable } from '@/utils/values/same';

export type Prefer = 'local' | 'remote';

type Entry = Record<string, unknown>;
type Shape = { id: string; content?: string };
type Sides<T> = { base: T; local: T; remote: T };

const SHAPES: Record<string, Shape> = {
  'notes.others': { id: 'id', content: 'text' },
  'todo.items': { id: 'id', content: 'value' },
  'quicklinks.links': { id: 'key', content: 'url' },
  'quicklinks.appLinks': { id: 'key', content: 'url' },
  'quicklinks.groups': { id: 'id' },
  'greeting.customEvents': { id: 'id', content: 'name' },
  'time.cities': { id: 'id' },
  'widgets.items': { id: 'id' },
};

const ALIKE: Record<string, string[]> = {
  'notes.others': ['text'],
  'todo.items': ['value', 'done'],
  'quicklinks.links': ['url', 'name', 'groupId'],
  'quicklinks.appLinks': ['url', 'name', 'groupId'],
  'greeting.customEvents': ['name', 'month', 'date'],
  'time.cities': ['zone', 'name'],
};

const FIELD_BY_FIELD = [
  'greeting.messages',
  'greeting.birthday',
  'background.dayFolders',
  'background.dayPacks',
  'background.themeFolders',
  'background.themePacks',
  'custom.options',
  'custom.saved',
];

const WRITTEN = [
  'app.tabName',
  'app.tabIcon',
  'app.palette',
  'greeting.name',
  'greeting.messages',
  'greeting.birthday',
  'search.placeholder',
  'countdown.date',
  'countdown.time',
  'custom.options',
  'custom.saved',
];

export const isWritten = (path: string) => {
  return path.endsWith('.name') || path.endsWith('.css') || WRITTEN.includes(path);
};

const POSITIONAL_ID = /^item-\d+$/;

const isEntry = (value: unknown): value is Entry => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const hasText = ({ text }: Entry) => typeof text === 'string' && text.trim() !== '';

const byId = (a: Entry, b: Entry) => (String(a.id) < String(b.id) ? -1 : 1);

function settled<T>({ base, local, remote }: Sides<T>) {
  if (same(local, remote) || same(remote, base)) {
    return { value: local };
  }

  return same(local, base) ? { value: remote } : null;
}

const longer = (local: unknown, remote: unknown) => {
  if (typeof local !== 'string' || typeof remote !== 'string') {
    return undefined;
  }

  return local.startsWith(remote) ? local : remote.startsWith(local) ? remote : undefined;
};

function mergeRules({ base, local, remote }: Sides<string>) {
  const [before, mine, theirs] = [base, local, remote].map((css) => rulesOf(String(css ?? '')));

  if (!mine || !theirs) {
    return null;
  }

  const sides = { base: before ?? [], local: mine, remote: theirs };
  const merged = importsFirst(mergeLists('', sides, 'local') as string[]);

  return same(merged, mine) ? local : same(merged, theirs) ? remote : merged.join('\n\n');
}

export function mergeText(sides: Sides<string>) {
  const { local, remote } = sides;

  return settled(sides)?.value ?? mergeRules(sides) ?? [local, remote].toSorted().join('\n\n');
}

export function notesIn({ id, text, pinned, others }: Entry): Entry[] {
  const open = { id, text, pinned };
  const rest = (Array.isArray(others) ? others : []) as Entry[];

  return [open, ...rest.filter((note) => !same(note, open))].filter(hasText).toSorted(byId);
}

export function withNotes(current: Entry, notes: Entry[]): Entry {
  const { id, text, pinned } = current;
  const written = hasText(current);
  const untouched = !written && id === '' && !notesIn(current).length;

  const open =
    notes.find((note) => note.id === id && note.text === text) ??
    notes.find((note) => note.text === text) ??
    notes.find((note) => note.id === id) ??
    (written || untouched ? notes.at(-1) : undefined) ??
    (written ? { id: '', text: '', pinned: false } : { id, text, pinned });

  return { ...current, ...open, others: notes.filter((note) => note !== open) };
}

function mergeSettings(type: string, { base, local, remote }: Sides<unknown>, prefer: Prefer) {
  if (!isEntry(local) || !isEntry(remote)) {
    return prefer === 'local' ? local : remote;
  }

  const before = isEntry(base) ? base : {};
  const names = [...new Set([...Object.keys(local), ...Object.keys(remote)])];

  const merged = Object.fromEntries(
    names.map((name) => {
      const path = `${type}.${name}`;
      const unset = isWritten(path) ? read(schema, path) : undefined;
      const sides = { base: before[name] ?? unset, local: local[name], remote: remote[name] };

      return [name, mergeSetting(path, sides, prefer)];
    }),
  );

  if (type !== 'notes') {
    return merged;
  }

  const notes = mergeSetting(
    'notes.others',
    { base: notesIn(before), local: notesIn(local), remote: notesIn(remote) },
    prefer,
  ) as Entry[];

  return withNotes({ ...merged, id: local.id, text: local.text, pinned: local.pinned }, notes);
}

function mergeEntry({ id, content }: Shape, sides: Sides<unknown>, prefer: Prefer): unknown[] {
  const { base, local, remote } = sides;
  const agreed = settled(sides);

  if (agreed) {
    return [agreed.value];
  }

  if (!isEntry(local) || !isEntry(remote)) {
    return [prefer === 'local' ? local : remote];
  }

  const before = isEntry(base) ? base : {};
  const names = [...new Set([...Object.keys(remote), ...Object.keys(local)])];

  const merged = Object.fromEntries(
    names.map((name) => {
      const field = { base: before[name], local: local[name], remote: remote[name] };
      const known = settled(field);

      if (known) {
        return [name, known.value];
      }

      if (name === 'settings') {
        return [name, mergeSettings(String(local.type), field, prefer)];
      }

      const kept = name === content ? longer(field.local, field.remote) : undefined;

      return [name, kept ?? field[prefer]];
    }),
  );

  if (!content) {
    return [merged];
  }

  const text = { base: before[content], local: local[content], remote: remote[content] };

  if (settled(text) || longer(text.local, text.remote) !== undefined) {
    return [merged];
  }

  const [first, second] = [local, remote].toSorted((a, b) => {
    return stable(a[content]) < stable(b[content]) ? 1 : -1;
  }) as [Entry, Entry];

  return [first, { ...second, [id]: `${String(second[id])}-${hash(stable(second[content]))}` }];
}

function ownId(entry: unknown, id?: string) {
  const own = id && isEntry(entry) ? entry[id] : undefined;

  return typeof own === 'string' && !POSITIONAL_ID.test(own) ? own : undefined;
}

function keyed(list: unknown[], id?: string, content?: string) {
  const counts = new Map<string, number>();

  return new Map(
    list.map((entry) => {
      const own = ownId(entry, id);
      const text = content && isEntry(entry) ? entry[content] : undefined;
      const key = own !== undefined ? `id:${own}` : stable(typeof text === 'string' ? text : entry);
      const count = counts.get(key) ?? 0;

      counts.set(key, count + 1);
      return [count ? `${key}#${count}` : key, entry] as const;
    }),
  );
}

type Keyed = Map<string, unknown>;

function mergedOrder(base: Keyed, local: Keyed, remote: Keyed) {
  const common = [...local.keys()].filter((key) => base.has(key));
  const before = [...base.keys()].filter((key) => local.has(key));

  const [lead, other] = same(common, before) ? [remote, local] : [local, remote];
  const order = [...lead.keys()];

  let at = 0;

  for (const key of other.keys()) {
    const index = order.indexOf(key);

    if (index === -1) {
      order.splice(at, 0, key);
      at += 1;
    } else {
      at = index + 1;
    }
  }

  return order;
}

function twins(path: string, base: Keyed, local: Keyed, remote: Keyed) {
  const fields = ALIKE[path];
  const dropped = new Set<string>();

  if (!fields) {
    return dropped;
  }

  const signature = (entry: unknown) => {
    return isEntry(entry) && entry[fields[0]!]
      ? stable(fields.map((field) => entry[field] ?? null))
      : undefined;
  };

  const added = (side: Keyed, other: Keyed) => {
    return [...side].filter(([key]) => !base.has(key) && !other.has(key));
  };

  const theirs = added(remote, local);

  for (const [key, entry] of added(local, remote)) {
    const at = theirs.findIndex(([, other]) => {
      return signature(entry) !== undefined && signature(other) === signature(entry);
    });

    if (at !== -1) {
      const [[other]] = theirs.splice(at, 1) as [[string, unknown]];

      dropped.add(key < other ? other : key);
    }
  }

  return dropped;
}

function withOwnIds(entries: unknown[], { id }: Shape) {
  const taken = new Set<unknown>();

  return entries.map((entry) => {
    if (!isEntry(entry) || !POSITIONAL_ID.test(String(entry[id]))) {
      return entry;
    }

    const own = taken.has(entry[id])
      ? { ...entry, [id]: `${String(entry[id])}-${hash(stable(entry))}` }
      : entry;

    taken.add(own[id]);
    return own;
  });
}

export function mergeLists(path: string, sides: Sides<unknown[]>, prefer: Prefer) {
  const agreed = settled(sides);

  if (agreed) {
    return agreed.value;
  }

  const shape = SHAPES[path] ?? { id: path.startsWith('custom.') ? 'id' : '' };

  const base = keyed(sides.base, shape.id, shape.content);
  const local = keyed(sides.local, shape.id, shape.content);
  const remote = keyed(sides.remote, shape.id, shape.content);
  const dropped = twins(path, base, local, remote);
  const order = mergedOrder(base, local, remote).filter((key) => !dropped.has(key));

  const merged = order.flatMap((key) => {
    if (local.has(key) && remote.has(key)) {
      const entries = { base: base.get(key), local: local.get(key), remote: remote.get(key) };

      return mergeEntry(shape, entries, prefer);
    }

    const entry = local.has(key) ? local.get(key) : remote.get(key);

    return base.has(key) && same(base.get(key), entry) ? [] : [entry];
  });

  return withOwnIds(merged, shape).filter((entry, index, all) => {
    const id = isEntry(entry) ? entry[shape.id] : undefined;

    return (
      typeof id !== 'string' ||
      order.includes(`id:${id}#1`) ||
      all.findIndex((other) => isEntry(other) && other[shape.id] === id) === index
    );
  });
}

const isFieldByField = (path: string) => {
  return FIELD_BY_FIELD.some((start) => path === start || path.startsWith(`${start}.`));
};

export function mergeSetting(path: string, sides: Sides<unknown>, prefer: Prefer): unknown {
  const { base, local, remote } = sides;
  const agreed = settled(sides);

  if (agreed) {
    return agreed.value;
  }

  if (path.endsWith('.css')) {
    return mergeText(sides as Sides<string>);
  }

  const isList = Array.isArray(read(schema, path)) || isFieldByField(path);

  if (isList && Array.isArray(local) && Array.isArray(remote)) {
    return mergeLists(path, { base: Array.isArray(base) ? base : [], local, remote }, prefer);
  }

  if (isFieldByField(path) && isEntry(local) && isEntry(remote)) {
    return mergeSettings(path, sides, prefer);
  }

  return sides[prefer];
}

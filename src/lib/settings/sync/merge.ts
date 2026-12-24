import { read, schema } from '@/lib/settings';
import { hash } from '@/utils/hash';
import { same, stable } from '@/utils/same';

export type Prefer = 'local' | 'remote';

type Entry = Record<string, unknown>;
type Shape = { id: string; content?: string };
type Sides<T> = { base: T; local: T; remote: T };

const SHAPES: Record<string, Shape> = {
  'notes.others': { id: 'id', content: 'text' },
  'todo.items': { id: 'id', content: 'value' },
  'quicklinks.links': { id: 'key', content: 'url' },
  'quicklinks.appLinks': { id: 'key', content: 'url' },
  'quicklinks.groups': { id: 'id', content: 'name' },
  'greeting.customEvents': { id: 'id', content: 'name' },
  'time.cities': { id: 'id' },
  'widgets.items': { id: 'id' },
};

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

  return local.includes(remote) ? local : remote.includes(local) ? remote : undefined;
};

export function mergeText(sides: Sides<string>) {
  const { local, remote } = sides;

  return settled(sides)?.value ?? longer(local, remote) ?? [local, remote].toSorted().join('\n\n');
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
      const sides = { base: before[name], local: local[name], remote: remote[name] };

      return [name, mergeSetting(`${type}.${name}`, sides, prefer)];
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

function keyed(list: unknown[], id?: string) {
  const counts = new Map<string, number>();

  return new Map(
    list.map((entry) => {
      const own = id && isEntry(entry) ? entry[id] : undefined;
      const key = typeof own === 'string' ? `id:${own}` : stable(entry);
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

export function mergeLists(path: string, sides: Sides<unknown[]>, prefer: Prefer) {
  const agreed = settled(sides);

  if (agreed) {
    return agreed.value;
  }

  const shape = SHAPES[path] ?? { id: '' };

  const base = keyed(sides.base, shape.id);
  const local = keyed(sides.local, shape.id);
  const remote = keyed(sides.remote, shape.id);
  const order = mergedOrder(base, local, remote);

  const merged = order.flatMap((key) => {
    if (local.has(key) && remote.has(key)) {
      const entries = { base: base.get(key), local: local.get(key), remote: remote.get(key) };

      return mergeEntry(shape, entries, prefer);
    }

    const entry = local.has(key) ? local.get(key) : remote.get(key);

    return base.has(key) && same(base.get(key), entry) ? [] : [entry];
  });

  return merged.filter((entry, index) => {
    const id = isEntry(entry) ? entry[shape.id] : undefined;

    return (
      typeof id !== 'string' ||
      order.includes(`id:${id}#1`) ||
      merged.findIndex((other) => isEntry(other) && other[shape.id] === id) === index
    );
  });
}

function mergeSetting(path: string, sides: Sides<unknown>, prefer: Prefer) {
  const { base, local, remote } = sides;
  const agreed = settled(sides);

  if (agreed) {
    return agreed.value;
  }

  if (Array.isArray(read(schema, path)) && Array.isArray(local) && Array.isArray(remote)) {
    return mergeLists(path, { base: Array.isArray(base) ? base : [], local, remote }, prefer);
  }

  return sides[prefer];
}

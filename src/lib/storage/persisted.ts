import { createStore, type StoreApi } from 'zustand/vanilla';

import { backend, type StoredChanges, type StoredValues } from '@/lib/storage/backend';
import { same, stable } from '@/utils/values/same';

type Entry = {
  reset: () => void;
  hydrate: (values: StoredValues) => void;
  receive: (changes: StoredChanges) => void;
  snapshot: () => StoredValues;
};

export type PersistedStore<T> = StoreApi<T> & {
  defaults: T;
  keys: () => string[];
  reset: () => void;
  replace: (values: unknown) => void;
};

const WRITE_GAP = 250;

const entries: Entry[] = [];
const ownWrites = new Map<string, string[]>();
let pending: StoredValues = {};
let flushQueued = false;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let lastFlush = -Infinity;
let listening = false;
let outside = false;
const known: StoredValues = {};

export const isFromOutside = () => outside;

export function fromOutside(action: () => void) {
  outside = true;

  try {
    action();
  } finally {
    outside = false;
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

function sanitize<T>(defaults: T, value: unknown): T {
  if (value === undefined) {
    return defaults;
  }

  if (defaults === null) {
    return value as T;
  }

  if (Array.isArray(defaults)) {
    return (Array.isArray(value) ? value : defaults) as T;
  }

  if (isPlainObject(defaults)) {
    if (!isPlainObject(value)) {
      return defaults;
    }

    const keys = Object.keys(defaults);

    if (keys.length === 0) {
      return value as T;
    }

    return Object.fromEntries(keys.map((key) => [key, sanitize(defaults[key], value[key])])) as T;
  }

  return (typeof value === typeof defaults ? value : defaults) as T;
}

function isOwnEcho(key: string, value: unknown) {
  const queue = ownWrites.get(key);
  const index = queue?.indexOf(stable(value)) ?? -1;

  if (index === -1) {
    ownWrites.delete(key);
    return false;
  }

  queue!.splice(0, index + 1);

  if (!queue!.length) {
    ownWrites.delete(key);
  }

  return true;
}

let lastWrite: Promise<void> = Promise.resolve();

function flush() {
  clearTimeout(flushTimer);
  flushQueued = false;

  const batch = pending;

  pending = {};

  const set: StoredValues = {};
  const removed: string[] = [];

  for (const [key, value] of Object.entries(batch)) {
    if (value === undefined) {
      removed.push(key);
    } else {
      set[key] = value;
    }

    known[key] = value;

    if (listening) {
      ownWrites.set(key, [...(ownWrites.get(key) ?? []), stable(value)]);
    }
  }

  if (!Object.keys(set).length && !removed.length) {
    return lastWrite;
  }

  lastFlush = performance.now();
  lastWrite = backend.write(set, removed).catch((error) => console.error('Failed to save', error));
  return lastWrite;
}

function write(changes: StoredValues) {
  Object.assign(pending, changes);

  if (flushQueued) {
    return;
  }

  flushQueued = true;

  const wait = lastFlush + WRITE_GAP - performance.now();

  if (wait > 0) {
    flushTimer = setTimeout(flush, wait);
  } else {
    queueMicrotask(() => flushQueued && flush());
  }
}

export const flushStorage = () => flush();

export const storageLoaded = () => listening;

export function createPersistedStore<T extends Record<string, unknown>>(
  name: string,
  defaults: T,
  { split = false }: { split?: boolean } = {},
): PersistedStore<T> {
  const store = createStore<T>()(() => defaults);
  const fields = Object.keys(defaults) as (keyof T & string)[];

  const keyOf = (field: string) => `${name}:${field}`;

  let receiving = false;

  const fromStorage = (values: StoredValues, current: T): T => {
    return split
      ? (Object.fromEntries(
          fields.map((field) => {
            const key = keyOf(field);

            return [field, key in values ? sanitize(defaults[field], values[key]) : current[field]];
          }),
        ) as T)
      : name in values
        ? sanitize(defaults, values[name])
        : current;
  };

  const toStorage = (state: T, previous?: T): StoredValues => {
    if (!split) {
      return previous === state ? {} : { [name]: state };
    }

    const changes: StoredValues = {};

    for (const field of fields) {
      if (!previous || state[field] !== previous[field]) {
        changes[keyOf(field)] = state[field];
      }
    }

    return changes;
  };

  store.subscribe((state, previous) => {
    if (receiving) {
      return;
    }

    const changes = toStorage(state, previous);

    if (Object.keys(changes).length) {
      write(changes);
    }
  });

  const keys = () => (split ? fields.map(keyOf) : [name]);

  const entry: Entry = {
    reset: () => store.setState(defaults, true),
    hydrate(values) {
      receiving = true;
      store.setState(fromStorage(values, defaults), true);
      receiving = false;
    },
    receive(changes) {
      const relevant = Object.keys(changes).filter((key) => keys().includes(key));

      if (!relevant.length) {
        return;
      }

      const resolved = Object.fromEntries(
        relevant.map((key) => {
          const fallback = split ? defaults[key.slice(name.length + 1) as keyof T] : defaults;

          return [key, changes[key] === undefined ? fallback : changes[key]];
        }),
      );

      receiving = true;
      fromOutside(() => store.setState(fromStorage(resolved, store.getState()), true));
      receiving = false;
    },
    snapshot: () => toStorage(store.getState()),
  };

  entries.push(entry);

  if (listening) {
    entry.hydrate(known);
  }

  return Object.assign(store, {
    defaults,
    keys,
    reset: () => store.setState(defaults, true),
    replace: (values: unknown) => store.setState(sanitize(defaults, values), true),
  });
}

function receiveAll(changes: StoredChanges) {
  if (!Object.keys(changes).length) {
    return;
  }

  Object.assign(known, changes);

  for (const entry of entries) {
    entry.receive(changes);
  }
}

export async function catchUp(stores: { keys: () => string[] }[]) {
  await flush();

  const keys = stores.flatMap((store) => store.keys());
  const before = new Map(keys.map((key) => [key, known[key]]));
  const values = await backend.load(keys);

  receiveAll(
    Object.fromEntries(
      Object.entries(values).filter(([key, value]) => {
        return !(key in pending) && known[key] === before.get(key) && !same(value, known[key]);
      }),
    ),
  );
}

type Upgrade = (values: StoredValues) => Promise<StoredValues>;

async function loadUpgraded(upgrade: Upgrade) {
  const values = await backend.load();
  const upgraded = await upgrade(values);
  const changes = Object.entries(upgraded);

  if (!changes.length) {
    return values;
  }

  await backend.write(
    Object.fromEntries(changes.filter(([, value]) => value !== undefined)),
    changes.filter(([, value]) => value === undefined).map(([key]) => key),
  );

  return { ...values, ...upgraded };
}

function loadAlone(upgrade: Upgrade): Promise<StoredValues> {
  return typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('mue-upgrade', () => loadUpgraded(upgrade))
    : loadUpgraded(upgrade);
}

export async function initStorage(upgrade?: Upgrade) {
  const values = await (upgrade ? loadAlone(upgrade) : backend.load());

  Object.assign(known, values);

  for (const entry of entries) {
    entry.hydrate(values);
  }

  listening = true;
  window.addEventListener('pagehide', flush);

  backend.subscribe((changes) => {
    const external = Object.fromEntries(
      Object.entries(changes).filter(([key, value]) => !isOwnEcho(key, value)),
    );

    receiveAll(external);
  });
}

export const resetStorage = () => {
  for (const entry of entries) {
    entry.reset();
  }
};

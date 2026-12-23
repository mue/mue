import { browser } from 'wxt/browser';

import { settingsStore } from '@/lib/settings';
import { schema, type Settings } from '@/lib/settings/schema';
import { isExtension } from '@/lib/storage/backend';

const PREFIX = 'sync:';
const PUSH_DELAY = 2000;
const MAX_ITEM_BYTES = 8192;
const LOCAL_ONLY = new Set(['experimental', 'app.sync']);

type Values = Record<string, unknown>;
type Area = Pick<Browser.storage.StorageArea, 'get' | 'set' | 'remove'>;

const syncedKeys = Object.entries(schema).flatMap(([section, fields]) =>
  LOCAL_ONLY.has(section)
    ? []
    : Object.keys(fields)
        .map((field) => `${section}.${field}`)
        .filter((key) => !LOCAL_ONLY.has(key)),
);

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const valueOf = (state: Settings, key: string) => {
  const [section, field] = key.split('.') as [keyof Settings, string];

  return (state[section] as Values)[field];
};

const fits = (key: string, value: unknown) => {
  return PREFIX.length + key.length + (JSON.stringify(value)?.length ?? 0) <= MAX_ITEM_BYTES;
};

function createSync(area: Area) {
  const remote = new Map<string, unknown>();
  let enabled = false;
  let queued: Values = {};
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function readRemote() {
    remote.clear();

    for (const [key, value] of Object.entries(await area.get(null))) {
      if (key.startsWith(PREFIX)) {
        remote.set(key.slice(PREFIX.length), value);
      }
    }
  }

  async function flush() {
    timer = undefined;
    const batch = queued;

    queued = {};
    const set: Values = {};

    for (const [key, value] of Object.entries(batch)) {
      if (!fits(key, value)) {
        console.warn(`Setting ${key} is too large to sync`);
        continue;
      }

      set[PREFIX + key] = value;
      remote.set(key, value);
    }

    if (!Object.keys(set).length) {
      return;
    }

    try {
      await area.set(set);
    } catch (error) {
      console.error('Failed to sync settings', error);
    }
  }

  function queue(changes: Values) {
    Object.assign(queued, changes);
    timer ??= setTimeout(flush, PUSH_DELAY);
  }

  function applyRemote(changes: Values) {
    const state = settingsStore.getState();
    const different = Object.entries(changes).filter(
      ([key, value]) => syncedKeys.includes(key) && !same(valueOf(state, key), value),
    );

    if (!different.length) {
      return;
    }

    const next = { ...state } as Record<string, Values>;

    for (const [key, value] of different) {
      const [section, field] = key.split('.') as [string, string];

      next[section] = { ...next[section], [field]: value };
    }

    settingsStore.replace(next);
  }

  async function enable() {
    enabled = true;
    await readRemote();

    if (remote.size > 0) {
      applyRemote(Object.fromEntries(remote));
    }

    const state = settingsStore.getState();
    const missing = syncedKeys.filter((key) => !remote.has(key));

    if (missing.length) {
      queue(Object.fromEntries(missing.map((key) => [key, valueOf(state, key)])));
    }
  }

  function disable() {
    enabled = false;
    clearTimeout(timer);
    timer = undefined;
    queued = {};
  }

  function onLocalChange(next: Settings, previous: Settings) {
    if (next.app.sync !== enabled) {
      if (next.app.sync) {
        void enable();
      } else {
        disable();
      }

      return;
    }

    if (!enabled) {
      return;
    }

    const changes: Values = {};

    for (const key of syncedKeys) {
      const value = valueOf(next, key);

      if (value !== valueOf(previous, key) && !same(value, remote.get(key))) {
        changes[key] = value;
      }
    }

    if (Object.keys(changes).length) {
      queue(changes);
    }
  }

  function onRemoteChange(changes: Record<string, { newValue?: unknown }>) {
    const values: Values = {};

    for (const [key, change] of Object.entries(changes)) {
      if (!key.startsWith(PREFIX) || change.newValue === undefined) {
        continue;
      }

      const name = key.slice(PREFIX.length);

      remote.set(name, change.newValue);
      values[name] = change.newValue;
    }

    if (enabled && Object.keys(values).length) {
      applyRemote(values);
    }
  }

  return { enable, disable, onLocalChange, onRemoteChange, flush, isEnabled: () => enabled };
}

export async function startSync() {
  if (!isExtension || !browser.storage.sync) {
    return;
  }

  const sync = createSync(browser.storage.sync);

  if (settingsStore.getState().app.sync) {
    await sync.enable();
  }

  settingsStore.subscribe((state, previous) => sync.onLocalChange(state, previous));

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      sync.onRemoteChange(changes);
    }
  });
}

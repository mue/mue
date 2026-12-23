import { createStore } from 'zustand/vanilla';
import { backend, isExtension, type RawChanges, type RawSettings } from '@/lib/settings/backend';

type SettingsState = { raw: RawSettings };

export const settingsStore = createStore<SettingsState>()(() => ({ raw: {} }));

const native = {
  setItem: Storage.prototype.setItem,
  removeItem: Storage.prototype.removeItem,
  clear: Storage.prototype.clear,
};

let pending: RawChanges = {};
let flushQueued = false;
const ownWrites = new Map<string, (string | null)[]>();

function isOwnEcho(key: string, value: string | null) {
  const queue = ownWrites.get(key);
  const index = queue?.indexOf(value) ?? -1;
  if (index === -1) {
    ownWrites.delete(key);
    return false;
  }
  queue!.splice(0, index + 1);
  if (!queue!.length) ownWrites.delete(key);
  return true;
}

function persist(changes: RawChanges) {
  Object.assign(pending, changes);
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(() => {
    flushQueued = false;
    const batch = pending;
    pending = {};
    if (isExtension) {
      for (const [key, value] of Object.entries(batch)) {
        ownWrites.set(key, [...(ownWrites.get(key) ?? []), value]);
      }
    }
    backend.write(batch).catch((error) => console.error('Failed to save settings', error));
  });
}

function apply(changes: RawChanges) {
  const raw = { ...settingsStore.getState().raw };
  let changed = false;
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) {
      if (key in raw) {
        delete raw[key];
        changed = true;
      }
    } else if (raw[key] !== value) {
      raw[key] = value;
      changed = true;
    }
  }
  if (changed) settingsStore.setState({ raw });
}

function mirror(changes: RawChanges) {
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) native.removeItem.call(localStorage, key);
    else native.setItem.call(localStorage, key, value);
  }
}

const snapshot = (): RawSettings =>
  Object.fromEntries(
    Object.keys(localStorage).map((key) => [key, localStorage.getItem(key) ?? '']),
  );

export function setRaw(changes: RawChanges) {
  mirror(changes);
  apply(changes);
  persist(changes);
}

function installBridge() {
  Storage.prototype.setItem = function (key: string, value: string) {
    native.setItem.call(this, key, value);
    if (this === localStorage) {
      const change = { [key]: String(value) };
      apply(change);
      persist(change);
    }
  };
  Storage.prototype.removeItem = function (key: string) {
    native.removeItem.call(this, key);
    if (this === localStorage) {
      apply({ [key]: null });
      persist({ [key]: null });
    }
  };
  Storage.prototype.clear = function () {
    native.clear.call(this);
    if (this === localStorage) {
      const removed = Object.fromEntries(
        Object.keys(settingsStore.getState().raw).map((key) => [key, null]),
      );
      apply(removed);
      persist(removed);
    }
  };
}

export async function initSettings() {
  const stored = await backend.load();
  if (stored === null) {
    const raw = snapshot();
    settingsStore.setState({ raw });
    if (isExtension) await backend.write(raw);
  } else {
    const stale = Object.keys(localStorage).filter((key) => !(key in stored));
    mirror({ ...Object.fromEntries(stale.map((key) => [key, null])), ...stored });
    settingsStore.setState({ raw: stored });
  }

  backend.subscribe((changes) => {
    if (changes === null) {
      settingsStore.setState({ raw: snapshot() });
      return;
    }
    if (isExtension) {
      const external = Object.fromEntries(
        Object.entries(changes).filter(([key, value]) => !isOwnEcho(key, value)),
      );
      mirror(external);
      apply(external);
    } else {
      apply(changes);
    }
  });

  installBridge();
}

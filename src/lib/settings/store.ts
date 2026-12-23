import { createStore } from 'zustand/vanilla';
import { backend, isExtension, type RawChanges, type RawSettings } from '@/lib/settings/backend';

type SettingsState = { raw: RawSettings };

const snapshot = (): RawSettings =>
  typeof localStorage === 'undefined'
    ? {}
    : Object.fromEntries(
        Object.keys(localStorage).map((key) => [key, localStorage.getItem(key) ?? '']),
      );

export const settingsStore = createStore<SettingsState>()(() => ({ raw: snapshot() }));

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
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
}

export function setRaw(changes: RawChanges) {
  mirror(changes);
  apply(changes);
  persist(changes);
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
}

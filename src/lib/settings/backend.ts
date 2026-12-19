import { browser } from 'wxt/browser';

export type RawSettings = Record<string, string>;
export type RawChanges = Record<string, string | null>;

export interface SettingsBackend {
  load(): Promise<RawSettings | null>;
  write(changes: RawChanges): Promise<void>;
  subscribe(listener: (changes: RawChanges | null) => void): () => void;
}

const PREFIX = 'setting:';
const MIGRATED = 'settingsMigrated';

const prefixed = (changes: RawChanges) => {
  const set: Record<string, string> = {};
  const removed: string[] = [];
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) removed.push(PREFIX + key);
    else set[PREFIX + key] = value;
  }
  return { set, removed };
};

function extensionBackend(area: Browser.storage.StorageArea): SettingsBackend {
  return {
    async load() {
      const all = await area.get(null);
      if (!all[MIGRATED]) return null;
      const settings: RawSettings = {};
      for (const [key, value] of Object.entries(all)) {
        if (key.startsWith(PREFIX) && typeof value === 'string') {
          settings[key.slice(PREFIX.length)] = value;
        }
      }
      return settings;
    },
    async write(changes) {
      const { set, removed } = prefixed(changes);
      await Promise.all([
        area.set({ ...set, [MIGRATED]: true }),
        removed.length ? area.remove(removed) : undefined,
      ]);
    },
    subscribe(listener) {
      const onChanged = (
        changes: Record<string, Browser.storage.StorageChange>,
        areaName: string,
      ) => {
        if (areaName !== 'local') return;
        const raw: RawChanges = {};
        for (const [key, change] of Object.entries(changes)) {
          if (!key.startsWith(PREFIX)) continue;
          raw[key.slice(PREFIX.length)] =
            typeof change.newValue === 'string' ? change.newValue : null;
        }
        if (Object.keys(raw).length) listener(raw);
      };
      browser.storage.onChanged.addListener(onChanged);
      return () => browser.storage.onChanged.removeListener(onChanged);
    },
  };
}

const webBackend: SettingsBackend = {
  async load() {
    return null;
  },
  async write() {},
  subscribe(listener) {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      listener(event.key === null ? null : { [event.key]: event.newValue });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  },
};

export const isExtension = Boolean(browser?.storage?.local);

export const backend: SettingsBackend = isExtension
  ? extensionBackend(browser.storage.local)
  : webBackend;

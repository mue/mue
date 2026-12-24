import { browser, type Browser } from 'wxt/browser';

export type StoredValues = Record<string, unknown>;
export type StoredChanges = Record<string, unknown>;

export interface StorageBackend {
  load(keys?: string[]): Promise<StoredValues>;
  write(set: StoredValues, removed: string[]): Promise<void>;
  subscribe(listener: (changes: StoredChanges) => void): () => void;
}

function extensionBackend(area: Browser.storage.StorageArea): StorageBackend {
  return {
    load: (keys) => area.get(keys ?? null),
    async write(set, removed) {
      await Promise.all([
        Object.keys(set).length ? area.set(set) : undefined,
        removed.length ? area.remove(removed) : undefined,
      ]);
    },
    subscribe(listener) {
      const onChanged = (
        changes: Record<string, Browser.storage.StorageChange>,
        areaName: string,
      ) => {
        if (areaName !== 'local') {
          return;
        }

        listener(
          Object.fromEntries(Object.entries(changes).map(([key, { newValue }]) => [key, newValue])),
        );
      };

      browser.storage.onChanged.addListener(onChanged);
      return () => browser.storage.onChanged.removeListener(onChanged);
    },
  };
}

const parse = (raw: string | null) => {
  if (raw === null) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
};

const webBackend: StorageBackend = {
  async load(keys) {
    return Object.fromEntries(
      (keys?.filter((key) => key in localStorage) ?? Object.keys(localStorage)).map((key) => [
        key,
        parse(localStorage.getItem(key)),
      ]),
    );
  },
  async write(set, removed) {
    for (const [key, value] of Object.entries(set)) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        console.error(`Failed to save ${key}`, error);
      }
    }

    for (const key of removed) {
      localStorage.removeItem(key);
    }
  },
  subscribe(listener) {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key === null) {
        return;
      }

      listener({ [event.key]: parse(event.newValue) });
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  },
};

export const isExtension = Boolean(browser?.storage?.local);

export const backend: StorageBackend = isExtension
  ? extensionBackend(browser.storage.local)
  : webBackend;

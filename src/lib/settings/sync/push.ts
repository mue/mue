import type { Browser } from 'wxt/browser';

import { read, schema, settingsStore } from '@/lib/settings';
import { type Document, documents } from '@/lib/settings/sync/documents';
import {
  headKey,
  ITEM_BYTES,
  itemBytes,
  type Items,
  partsOf,
  readDocument,
  TOTAL_BYTES,
  totalBytes,
  writeDocument,
} from '@/lib/settings/sync/remote';
import { earlierThan, syncState, thisDevice, type Unsent } from '@/lib/settings/sync/state';
import { earlierKeys, isOn, plainKeys, PREFIX } from '@/lib/settings/sync/synced-keys';
import { withCurrentPaths } from '@/lib/settings/upgrades/former';
import { withSyncedInfo } from '@/lib/settings/upgrades/quote-info';
import { same } from '@/utils/values/same';

export const RETRY_DELAY = 60_000;

export type Area = Pick<Browser.storage.StorageArea, 'get' | 'set' | 'remove'>;

export function createPush(area: Area, schedule: (delay: number) => void) {
  const gaps = new Map<string, number>();

  async function write(items: Items, set: Items): Promise<Unsent | null> {
    try {
      await area.set(set);
    } catch (error) {
      console.warn('Could not sync:', error);

      return /quota/i.test(String(error)) && !/write_operations/i.test(String(error))
        ? 'size'
        : 'waiting';
    }

    Object.assign(items, set);
    return null;
  }

  async function remove(items: Items, keys: string[]) {
    if (!keys.length) {
      return;
    }

    await area.remove(keys).catch((error) => console.warn('Could not tidy sync:', error));

    for (const key of keys) {
      delete items[key];
    }
  }

  async function sendSettings(items: Items, unsent: Record<string, Unsent>) {
    const state = settingsStore.getState();
    const set: Items = {};

    const synced = withCurrentPaths(withSyncedInfo(items), PREFIX);

    let total = totalBytes(items);

    for (const key of plainKeys) {
      const item = PREFIX + key;
      const value = read(state, key);

      if (same(value, synced[item] ?? read(schema, key))) {
        continue;
      }

      const bytes = itemBytes(item, value);
      const after = total + bytes - (item in items ? itemBytes(item, items[item]) : 0);

      if (bytes > ITEM_BYTES || after > TOTAL_BYTES) {
        unsent[key] = 'size';
      } else {
        set[item] = value;
        total = after;
      }
    }

    if (!Object.keys(set).length) {
      return;
    }

    const problem = await write(items, set);
    const sent = Object.entries(set).map(([item, value]) => [item.slice(PREFIX.length), value]);

    if (problem) {
      sent.forEach(([key]) => (unsent[key as string] = problem));
    } else if (isOn()) {
      const { settings } = syncState.getState();

      syncState.setState({ settings: { ...settings, ...Object.fromEntries(sent) } });
    }
  }

  function toSend(document: Document, items: Items) {
    const { name, empty } = document;
    const agreed = syncState.getState().documents[name];
    const value = document.read(settingsStore.getState());
    const remote = readDocument(items, name).state;

    if (remote === 'incomplete') {
      const since = gaps.get(name) ?? Date.now();

      gaps.set(name, since);

      if (Date.now() - since < RETRY_DELAY) {
        schedule(RETRY_DELAY);
        return [];
      }
    }

    gaps.delete(name);

    if (
      remote === 'missing' ? same(value, empty) : remote === 'read' && same(value, agreed?.value)
    ) {
      return [];
    }

    const device = thisDevice();
    const seen = { ...agreed?.seen, [device]: (agreed?.seen[device] ?? 0) + 1 };
    const set = writeDocument(name, value, seen, device);

    const earlier = earlierThan(agreed);

    return [{ name, value, seen, earlier, set, bytes: set ? totalBytes(set) : Infinity }];
  }

  async function sendDocuments(items: Items, unsent: Record<string, Unsent>) {
    const changed = documents
      .flatMap((document) => toSend(document, items))
      .toSorted((a, b) => a.bytes - b.bytes);

    for (const { name, value, seen, earlier, set } of changed) {
      const parts = partsOf(items, name);
      const stale = parts.filter((key) => !set || !(key in set));
      const others = Object.entries(items).filter(([key]) => {
        return key !== headKey(name) && !parts.includes(key);
      });

      if (!set || totalBytes({ ...Object.fromEntries(others), ...set }) > TOTAL_BYTES) {
        unsent[name] = 'size';
        continue;
      }

      if (totalBytes({ ...items, ...set }) > TOTAL_BYTES) {
        await remove(items, stale);
      }

      const problem = await write(items, set);

      if (!isOn()) {
        return;
      }

      if (problem) {
        unsent[name] = problem;
        continue;
      }

      const { documents: agreed } = syncState.getState();

      syncState.setState({ documents: { ...agreed, [name]: { value, seen, earlier } } });
      await remove(
        items,
        stale.filter((key) => key in items),
      );
    }
  }

  async function tidy(items: Items, unsent: Record<string, Unsent>) {
    const earlier = documents
      .filter(({ name }) => !(name in unsent) && !gaps.has(name))
      .flatMap((document) => earlierKeys(document, items));

    await remove(items, earlier);
  }

  return async function push(items: Items) {
    const unsent: Record<string, Unsent> = {};

    await sendSettings(items, unsent);

    if (isOn()) {
      await sendDocuments(items, unsent);
    }

    if (!isOn()) {
      return;
    }

    await tidy(items, unsent);

    if (!same(unsent, syncState.getState().unsent)) {
      syncState.setState({ unsent });
    }

    if (Object.values(unsent).includes('waiting')) {
      schedule(RETRY_DELAY);
    }
  };
}

import { browser, type Browser } from 'wxt/browser';

import { read, schema, settingsStore, type Settings } from '@/lib/settings';
import { documents, settingKeys, writeSetting, type Document } from '@/lib/settings/sync/documents';
import {
  headKey,
  isDocumentItem,
  ITEM_BYTES,
  itemBytes,
  partsOf,
  readDocument,
  TOTAL_BYTES,
  totalBytes,
  writeDocument,
  type Items,
} from '@/lib/settings/sync/remote';
import {
  forgetAgreed,
  syncState,
  thisDevice,
  type Agreed,
  type Seen,
  type Unsent,
} from '@/lib/settings/sync/state';
import { currentItems, withCurrentPaths } from '@/lib/settings/upgrades/former';
import { withSyncedInfo } from '@/lib/settings/upgrades/quote-info';
import { isExtension } from '@/lib/storage/backend';
import { catchUp, flushStorage, fromOutside } from '@/lib/storage/persisted';
import { hash } from '@/utils/values/hash';
import { same, stable } from '@/utils/values/same';

const PREFIX = 'sync:';
const PUSH_DELAY = 2000;
const RECEIVE_DELAY = 50;
const RETRY_DELAY = 60_000;
const START_LIMIT = 500;
const LOCAL_ONLY = 'app.sync';

type Area = Pick<Browser.storage.StorageArea, 'get' | 'set' | 'remove'>;

const inDocuments = documents.flatMap(({ settings }) => settings);

const plainKeys = settingKeys.filter((key) => key !== LOCAL_ONLY && !inDocuments.includes(key));

const isOn = () => settingsStore.getState().app.sync;

const covers = (seen: Seen, other: Seen, except?: string) => {
  return Object.entries(other).every(([device, count]) => {
    return device === except || (seen[device] ?? 0) >= count;
  });
};

const join = (a: Seen, b: Seen): Seen => {
  return Object.fromEntries(
    Object.keys({ ...a, ...b }).map((device) => [device, Math.max(a[device] ?? 0, b[device] ?? 0)]),
  );
};

const earlierKeys = ({ settings }: Document, items: Items) => {
  return settings.map((key) => PREFIX + key).filter((key) => key in items);
};

function earlierValue(document: Document, items: Items) {
  const values = document.settings.map((key) => [key, items[PREFIX + key]] as const);

  if (values.every(([, value]) => value === undefined)) {
    return undefined;
  }

  const [, value] = values[0]!;

  return document.name === 'notes'
    ? document.read({
        notes: Object.fromEntries(
          values.map(([key, field]) => [key.slice(document.name.length + 1), field]),
        ),
      })
    : typeof value === typeof document.empty &&
        Array.isArray(value) === Array.isArray(document.empty)
      ? value
      : undefined;
}

function receive(document: Document, items: Items, local: unknown) {
  const { documents: agreed, folded, device } = syncState.getState();
  const { name, empty, merge } = document;

  const remote = readDocument(items, name);
  const known = agreed[name];

  let value = local;
  let next: Agreed | undefined = remote.state === 'missing' ? undefined : known;

  if (remote.state === 'read' && !(known && same(remote.seen, known.seen))) {
    const seen = join(known?.seen ?? {}, remote.seen);

    const unconfirmed = known && covers(known.seen, remote.seen, device);
    const base = known && covers(remote.seen, known.seen) ? known.value : empty;

    if (!unconfirmed) {
      value = merge({ base, local, remote: remote.value }, known ? 'local' : 'remote');
    }

    next = { value: remote.value, seen };
  }

  const earlier = earlierValue(document, items);
  const sum = earlier === undefined ? undefined : hash(stable(earlier));

  if (sum !== undefined && folded[name] !== sum) {
    value = merge({ base: empty, local: value, remote: earlier }, next ? 'local' : 'remote');
  }

  return { value, agreed: next, folded: sum ?? folded[name] };
}

function pull(given: Items) {
  const items = withCurrentPaths(withSyncedInfo(given), PREFIX);
  const before = settingsStore.getState();
  const agreed = withCurrentPaths(syncState.getState().settings);

  const agreedSettings: Record<string, unknown> = {};
  const agreedDocuments: Record<string, Agreed> = {};
  const folded: Record<string, string> = {};

  let state = before;

  for (const key of plainKeys) {
    const remote = items[PREFIX + key];
    const local = read(state, key);

    if (remote === undefined) {
      agreedSettings[key] = read(schema, key);
      continue;
    }

    if (!same(local, remote) && (!(key in agreed) || same(local, agreed[key]))) {
      state = writeSetting(state, key, remote);
    }

    agreedSettings[key] = remote;
  }

  for (const document of documents) {
    const { name } = document;
    const local = document.read(state);
    const received = receive(document, items, local);

    if (!same(local, received.value)) {
      state = document.write(state, received.value);
    }

    if (received.agreed) {
      agreedDocuments[name] = received.agreed;
    }

    if (received.folded) {
      folded[name] = received.folded;
    }
  }

  const widgets = currentItems(state.widgets.items);

  if (widgets !== state.widgets.items) {
    state = { ...state, widgets: { ...state.widgets, items: widgets } };
  }

  if (state !== before) {
    fromOutside(() => settingsStore.replace(state));
  }

  syncState.setState({ settings: agreedSettings, documents: agreedDocuments, folded });
}

function createSync(area: Area) {
  const gaps = new Map<string, number>();

  let timer: ReturnType<typeof setTimeout> | undefined;
  let due = Infinity;
  let last: Promise<unknown> = Promise.resolve();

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

    let total = totalBytes(items);

    for (const key of plainKeys) {
      const item = PREFIX + key;
      const value = read(state, key);

      if (same(value, items[item] ?? null)) {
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

    return [{ name, value, seen, set, bytes: set ? totalBytes(set) : Infinity }];
  }

  async function sendDocuments(items: Items, unsent: Record<string, Unsent>) {
    const changed = documents
      .flatMap((document) => toSend(document, items))
      .toSorted((a, b) => a.bytes - b.bytes);

    for (const { name, value, seen, set } of changed) {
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

      syncState.setState({ documents: { ...agreed, [name]: { value, seen } } });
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

  async function push(items: Items) {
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
  }

  async function step(onPulled?: () => void) {
    try {
      const items = await area.get(null);

      await catchUp([settingsStore, syncState]);

      if (isOn()) {
        pull(items);
        onPulled?.();
        await push(items);
        await flushStorage();
      }
    } catch (error) {
      console.error('Failed to sync settings', error);
      schedule(RETRY_DELAY);
    } finally {
      onPulled?.();
    }
  }

  function run(onPulled?: () => void) {
    const alone = () => {
      return navigator.locks
        ? navigator.locks.request('mue-sync', () => step(onPulled))
        : step(onPulled);
    };

    last = last.then(alone, alone);
    return last;
  }

  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    due = Infinity;
  }

  function schedule(delay: number) {
    const at = Date.now() + delay;

    if (at >= due) {
      return;
    }

    cancel();
    due = at;

    timer = setTimeout(() => {
      cancel();
      void run();
    }, delay);
  }

  function onLocalChange(next: Settings, previous: Settings) {
    if (next.app.sync && !previous.app.sync) {
      void run();
    } else if (next.app.sync) {
      schedule(PUSH_DELAY);
    } else if (previous.app.sync) {
      cancel();
      forgetAgreed();
    }
  }

  function onRemoteChange(keys: string[]) {
    if (isOn() && keys.some((key) => key.startsWith(PREFIX) || isDocumentItem(key))) {
      schedule(RECEIVE_DELAY);
    }
  }

  return { run, schedule, onLocalChange, onRemoteChange };
}

export async function startSync() {
  if (!isExtension || !browser.storage.sync) {
    return;
  }

  const sync = createSync(browser.storage.sync);

  if (isOn()) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, START_LIMIT);
      void sync.run(resolve);
    });
  }

  settingsStore.subscribe((state, previous) => sync.onLocalChange(state, previous));

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      sync.onRemoteChange(Object.keys(changes));
    }
  });

  window.addEventListener('online', () => {
    if (isOn()) {
      sync.schedule(0);
    }
  });
}

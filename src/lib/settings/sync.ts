import { browser } from 'wxt/browser';
import EventBus from '@/lib/eventbus';
import { isExtension, type RawChanges } from '@/lib/settings/backend';
import { schema } from '@/lib/settings/schema';
import { setRaw, settingsStore } from '@/lib/settings/store';

export const SYNC_TOGGLE = 'syncSettings';

const PREFIX = 'sync:';
const PUSH_DELAY = 2000;
const MAX_ITEM_BYTES = 8192;
const LOCAL_ONLY = new Set<string>([
  'customBackground',
  'installed',
  'enabledPacks',
  'showWelcome',
  'statsData',
  'statsProgress',
  'achievements',
  'achievementTimestamps',
  'favourite',
  'favouriteQuote',
  'experimental',
  'debugtimeout',
]);

export const syncedKeys = Object.keys(schema).filter((key) => !LOCAL_ONLY.has(key));
const synced = new Set(syncedKeys);

type Area = Pick<Browser.storage.StorageArea, 'get' | 'set' | 'remove'>;

const fits = (key: string, value: string) =>
  PREFIX.length + key.length + JSON.stringify(value).length <= MAX_ITEM_BYTES;

export function createSync(area: Area) {
  const remote = new Map<string, string>();
  let enabled = false;
  let queued: RawChanges = {};
  let timer: ReturnType<typeof setTimeout> | undefined;

  const local = () => settingsStore.getState().raw;

  async function readRemote() {
    remote.clear();
    for (const [key, value] of Object.entries(await area.get(null))) {
      if (key.startsWith(PREFIX) && typeof value === 'string')
        remote.set(key.slice(PREFIX.length), value);
    }
  }

  async function flush() {
    timer = undefined;
    const batch = queued;
    queued = {};
    const set: Record<string, string> = {};
    const removed: string[] = [];
    for (const [key, value] of Object.entries(batch)) {
      if (value === null) {
        removed.push(PREFIX + key);
        remote.delete(key);
      } else if (fits(key, value)) {
        set[PREFIX + key] = value;
        remote.set(key, value);
      } else {
        console.warn(`Setting ${key} is too large to sync`);
      }
    }
    try {
      await Promise.all([
        Object.keys(set).length ? area.set(set) : undefined,
        removed.length ? area.remove(removed) : undefined,
      ]);
    } catch (error) {
      console.error('Failed to sync settings', error);
    }
  }

  function queue(changes: RawChanges) {
    Object.assign(queued, changes);
    timer ??= setTimeout(flush, PUSH_DELAY);
  }

  function applyRemote(changes: RawChanges) {
    const raw = local();
    const different = Object.fromEntries(
      Object.entries(changes).filter(
        ([key, value]) => synced.has(key) && (raw[key] ?? null) !== value,
      ),
    );
    if (!Object.keys(different).length) return;
    setRaw(different);
    EventBus.emit('refresh', 'other');
    EventBus.emit('refresh', 'widgets');
  }

  async function enable() {
    enabled = true;
    await readRemote();
    if (remote.size > 0) {
      applyRemote(Object.fromEntries(remote));
      const raw = local();
      const missing = syncedKeys.filter((key) => raw[key] !== undefined && !remote.has(key));
      if (missing.length)
        queue(Object.fromEntries(missing.map((key) => [key, raw[key] as string])));
    } else {
      const raw = local();
      queue(
        Object.fromEntries(
          syncedKeys
            .filter((key) => raw[key] !== undefined)
            .map((key) => [key, raw[key] as string]),
        ),
      );
    }
  }

  function disable() {
    enabled = false;
    clearTimeout(timer);
    timer = undefined;
    queued = {};
  }

  function onLocalChange(next: Record<string, string>, previous: Record<string, string>) {
    const toggled = next[SYNC_TOGGLE] === 'true';
    if (toggled !== enabled) {
      if (toggled) void enable();
      else disable();
      return;
    }
    if (!enabled) return;

    const changes: RawChanges = {};
    for (const key of syncedKeys) {
      const value = next[key] ?? null;
      if (value !== (previous[key] ?? null) && value !== (remote.get(key) ?? null))
        changes[key] = value;
    }
    if (Object.keys(changes).length) queue(changes);
  }

  function onRemoteChange(changes: Record<string, { newValue?: unknown }>) {
    const raw: RawChanges = {};
    for (const [key, change] of Object.entries(changes)) {
      if (!key.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      const value = typeof change.newValue === 'string' ? change.newValue : null;
      if (value === null) remote.delete(name);
      else remote.set(name, value);
      raw[name] = value;
    }
    if (enabled && Object.keys(raw).length) applyRemote(raw);
  }

  return { enable, disable, onLocalChange, onRemoteChange, flush, isEnabled: () => enabled };
}

export async function startSync() {
  if (!isExtension || !browser.storage.sync) return;

  const sync = createSync(browser.storage.sync);
  if (settingsStore.getState().raw[SYNC_TOGGLE] === 'true') await sync.enable();

  settingsStore.subscribe((state, previous) => sync.onLocalChange(state.raw, previous.raw));
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') sync.onRemoteChange(changes);
  });
}

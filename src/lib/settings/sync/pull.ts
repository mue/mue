import { read, schema, settingsStore } from '@/lib/settings';
import { documents, writeSetting, type Document } from '@/lib/settings/sync/documents';
import { readDocument, type Items } from '@/lib/settings/sync/remote';
import { syncState, type Agreed, type Seen } from '@/lib/settings/sync/state';
import { plainKeys, PREFIX } from '@/lib/settings/sync/synced-keys';
import { currentItems, withCurrentPaths } from '@/lib/settings/upgrades/former';
import { withSyncedInfo } from '@/lib/settings/upgrades/quote-info';
import { fromOutside } from '@/lib/storage/persisted';
import { hash } from '@/utils/values/hash';
import { same, stable } from '@/utils/values/same';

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

export function pull(given: Items) {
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

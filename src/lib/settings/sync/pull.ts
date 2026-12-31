import { read, schema, settingsStore, type Settings } from '@/lib/settings';
import { documents, writeSetting, type Document } from '@/lib/settings/sync/documents';
import { isWritten, mergeSetting, type Prefer } from '@/lib/settings/sync/merge';
import { readDocument, type Items } from '@/lib/settings/sync/remote';
import { earlierThan, syncState, type Agreed, type Seen } from '@/lib/settings/sync/state';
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

export function earlierValue(document: Document, items: Items) {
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

const COLUMNS = ['left', 'center', 'right'];

function inExistingGroups(items: Settings['widgets']['items']) {
  const groups = items.filter(({ type }) => type === 'group').map(({ id }) => id);
  const columns = new Set<string>([...COLUMNS, ...groups]);
  const lost = ({ column }: (typeof items)[number]) => column !== undefined && !columns.has(column);

  return items.some(lost)
    ? items.map((item) => (lost(item) ? { ...item, column: undefined } : item))
    : items;
}

function mergeChosen(
  path: string,
  sides: { base: unknown; local: unknown; remote: unknown },
  prefer: Prefer,
  merge: (sides: { base: unknown; local: unknown; remote: unknown }, prefer: Prefer) => unknown,
) {
  const { base, local, remote } = sides;

  return path.endsWith('.css') || path === 'app.customCss'
    ? merge(prefer === 'local' ? { base, local: remote, remote: local } : sides, 'remote')
    : merge(sides, prefer);
}

function receive(document: Document, items: Items, local: unknown, chosen?: Prefer) {
  const state = syncState.getState();
  const { device } = state;
  const agreed = chosen ? {} : state.documents;
  const folded: Record<string, string> = chosen ? {} : state.folded;
  const { name, empty, merge } = document;

  const remote = readDocument(items, name);
  const known = agreed[name];

  let value = local;
  let next: Agreed | undefined = remote.state === 'missing' ? undefined : known;

  if (remote.state === 'read' && !(known && same(remote.seen, known.seen))) {
    const seen = join(known?.seen ?? {}, remote.seen);

    const unconfirmed = known && covers(known.seen, remote.seen, device);
    const versions = known ? [known, ...(known.earlier ?? [])] : [];
    const shared = versions.find((version) => covers(remote.seen, version.seen));
    const base = shared ? shared.value : empty;

    if (!unconfirmed) {
      const sides = { base, local, remote: remote.value };

      value = chosen
        ? mergeChosen(name, sides, chosen, merge)
        : merge(sides, known ? 'local' : 'remote');
    }

    const earlier = unconfirmed ? known.earlier : earlierThan(known);

    next = { value: remote.value, seen, earlier };
  }

  const earlier = earlierValue(document, items);

  if (chosen === 'remote' && remote.state === 'missing' && Array.isArray(empty) && empty.length) {
    value = merge({ base: [], local, remote: empty }, chosen);
  }

  const sum = earlier === undefined ? undefined : hash(stable(earlier));

  if (sum !== undefined && folded[name] !== sum) {
    value = merge(
      { base: empty, local: value, remote: earlier },
      chosen ?? (next ? 'local' : 'remote'),
    );
  }

  return { value, agreed: next, folded: sum ?? folded[name] };
}

function chosenValue(key: string, local: unknown, item: unknown, chosen: Prefer) {
  const unset = read(schema, key);
  const remote = item ?? unset;

  if (!isWritten(key)) {
    return chosen === 'local' ? local : remote;
  }

  return mergeChosen(key, { base: unset, local, remote }, chosen, (sides, prefer) => {
    return mergeSetting(key, sides, prefer);
  });
}

export function pull(given: Items, chosen?: Prefer) {
  const items = withCurrentPaths(withSyncedInfo(given), PREFIX);
  const before = settingsStore.getState();
  const agreed = chosen ? {} : withCurrentPaths(syncState.getState().settings);

  const agreedSettings: Record<string, unknown> = {};
  const agreedDocuments: Record<string, Agreed> = {};
  const folded: Record<string, string> = {};

  let state = before;

  for (const key of plainKeys) {
    const item = items[PREFIX + key];
    const unset = read(schema, key);
    const local = read(state, key);
    const remote = item ?? unset;

    let value = local;

    if (chosen) {
      value = chosenValue(key, local, item, chosen);
    } else if (item !== undefined) {
      const joining = !(key in agreed);
      const sides = { base: joining ? unset : agreed[key], local, remote };

      value = mergeSetting(key, sides, joining ? 'remote' : 'local');
    }

    if (!same(local, value)) {
      state = writeSetting(state, key, value);
    }

    agreedSettings[key] = remote;
  }

  for (const document of documents) {
    const { name } = document;
    const local = document.read(state);
    const received = receive(document, items, local, chosen);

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

  const widgets = inExistingGroups(currentItems(state.widgets.items));

  if (widgets !== state.widgets.items) {
    state = { ...state, widgets: { ...state.widgets, items: widgets } };
  }

  if (state !== before) {
    fromOutside(() => settingsStore.replace(state));
  }

  syncState.setState({
    settings: agreedSettings,
    documents: agreedDocuments,
    folded,
    ...(chosen && { join: '', since: 0 }),
  });
}

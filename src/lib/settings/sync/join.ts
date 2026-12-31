import { read, schema, settingsStore } from '@/lib/settings';
import { documents } from '@/lib/settings/sync/documents';
import type { Prefer } from '@/lib/settings/sync/merge';
import { earlierValue } from '@/lib/settings/sync/pull';
import { isDocumentItem, readDocument, type Items } from '@/lib/settings/sync/remote';
import { syncState } from '@/lib/settings/sync/state';
import { plainKeys, PREFIX } from '@/lib/settings/sync/synced-keys';
import { withCurrentPaths } from '@/lib/settings/upgrades/former';
import { withSyncedInfo } from '@/lib/settings/upgrades/quote-info';
import { same } from '@/utils/values/same';

const ARRIVAL_LIMIT = 10 * 60_000;

const hasSynced = (items: Items) => {
  return Object.keys(items).some((key) => key.startsWith(PREFIX) || isDocumentItem(key));
};

function fromElsewhere(items: Items) {
  const { settings, documents: agreed } = syncState.getState();

  if (!Object.keys(settings).length) {
    return true;
  }

  const setting = plainKeys.some((key) => {
    const item = items[PREFIX + key];

    return item !== undefined && !same(item, settings[key]);
  });

  return (
    setting ||
    documents.some(({ name }) => {
      const remote = readDocument(items, name);

      return remote.state === 'read' && !same(remote.value, agreed[name]?.value);
    })
  );
}

function differs(items: Items) {
  const state = settingsStore.getState();

  const setting = plainKeys.some((key) => {
    return !same(read(state, key), items[PREFIX + key] ?? read(schema, key));
  });

  return (
    setting ||
    documents.some((document) => {
      const remote = readDocument(items, document.name);
      const synced =
        remote.state === 'read' ? remote.value : (earlierValue(document, items) ?? document.empty);

      return remote.state !== 'incomplete' && !same(document.read(state), synced);
    })
  );
}

export function joining(given: Items): Prefer | 'asking' | undefined {
  const { join, since } = syncState.getState();

  if (join !== 'new') {
    return join || undefined;
  }

  const items = withCurrentPaths(withSyncedInfo(given), PREFIX);
  const now = Date.now();

  if (since && now - since > ARRIVAL_LIMIT) {
    syncState.setState({ join: '', since: 0 });
  } else if (hasSynced(items) && fromElsewhere(items)) {
    if (differs(items)) {
      syncState.setState({ join: 'asking' });
      return 'asking';
    }

    const complete = documents.every(({ name }) => {
      return readDocument(items, name).state !== 'incomplete';
    });

    if (complete) {
      syncState.setState({ join: '', since: 0 });
    }
  } else if (!since) {
    syncState.setState({ since: now });
  }

  return undefined;
}

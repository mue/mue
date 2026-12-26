import { getSetting, setSetting, settingsStore } from '@/lib/settings';

import type { QuickLinkGroup } from '@/features/quicklinks/api/links/groups-utils';
import { readQuicklinks, writeQuicklinks } from '@/features/quicklinks/api/links/quicklinks-utils';

type Scope = string | null;

const readGroups = (scope: Scope) => getSetting('quicklinks.groups', scope);

const writeGroups = (groups: QuickLinkGroup[], scope: Scope) => {
  return setSetting('quicklinks.groups', groups, scope);
};

const isThere = (scope: Scope) => {
  return scope === null || settingsStore.getState().widgets.items.some(({ id }) => id === scope);
};

export function addGroup(name: string, scope: Scope = null) {
  const groups = readGroups(scope);
  const id = crypto.randomUUID();

  writeGroups([...groups, { id, name }], scope);

  if (!groups.length) {
    setSetting('quicklinks.grouped', true, scope);
  }

  return id;
}

export function renameGroup(id: string, name: string, scope: Scope = null) {
  const groups = readGroups(scope).map((group) => (group.id === id ? { ...group, name } : group));

  writeGroups(groups, scope);
}

export function removeGroup(id: string, scope: Scope = null) {
  const groups = readGroups(scope);
  const links = readQuicklinks(scope);

  const index = groups.findIndex((group) => group.id === id);
  const group = groups[index];
  const members = links.filter(({ groupId }) => groupId === id).map(({ key }) => key);

  writeQuicklinks(
    links.map((link) => (link.groupId === id ? { ...link, groupId: null } : link)),
    scope,
  );

  writeGroups(
    groups.filter((item) => item !== group),
    scope,
  );

  return () => {
    if (!group || !isThere(scope)) {
      return;
    }

    const others = readGroups(scope).filter((item) => item.id !== id);

    writeGroups(others.toSpliced(index, 0, group), scope);

    writeQuicklinks(
      readQuicklinks(scope).map((link) => {
        return members.includes(link.key) && !link.groupId ? { ...link, groupId: id } : link;
      }),
      scope,
    );
  };
}

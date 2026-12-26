type Link = { groupId?: string | null };

export function byGroup<T extends Link, G extends { id: string }>(links: T[], groups: G[]) {
  const known = new Set<string | null | undefined>(groups.map(({ id }) => id));

  return {
    loose: links.filter(({ groupId }) => !known.has(groupId)),
    filled: groups
      .map((group) => ({ group, members: links.filter(({ groupId }) => groupId === group.id) }))
      .filter(({ members }) => members.length > 0),
  };
}

export function inShownOrder<T extends Link>(
  links: T[],
  groups: { id: string }[],
  grouped: boolean,
) {
  if (!grouped) {
    return links;
  }

  const { loose, filled } = byGroup(links, groups);

  return [...loose, ...filled.flatMap(({ members }) => members)];
}

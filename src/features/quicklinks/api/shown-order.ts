type Link = { groupId?: string | null };

export function inShownOrder<T extends Link>(
  links: T[],
  groups: { id: string }[],
  grouped: boolean,
) {
  if (!grouped) {
    return links;
  }

  return [
    ...links.filter(({ groupId }) => !groupId),
    ...groups.flatMap(({ id }) => links.filter(({ groupId }) => groupId === id)),
  ];
}

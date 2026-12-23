import { readList, writeList } from '@/features/quicklinks/api/stored-list';

export type QuickLinkGroup = { id: string; name: string; [field: string]: unknown };

export const readGroups = () => readList<QuickLinkGroup>('quicklinks_groups', 'quicklinks groups');
export const writeGroups = (data: QuickLinkGroup[]) =>
  writeList('quicklinks_groups', 'quicklinks groups', data);

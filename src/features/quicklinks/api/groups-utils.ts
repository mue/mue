import { getSetting, setSetting } from '@/lib/settings';

export type QuickLinkGroup = { id: string; name: string; [field: string]: unknown };

export const readGroups = () => getSetting('quicklinks.groups');
export const writeGroups = (data: QuickLinkGroup[]) => setSetting('quicklinks.groups', data);

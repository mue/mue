import { readList, writeList } from '@/features/quicklinks/api/stored-list';
import type { QuickLink } from '@/features/quicklinks/api/types';

export const readQuicklinks = () => readList<QuickLink>('quicklinks', 'quicklinks');
export const writeQuicklinks = (data: QuickLink[]) => writeList('quicklinks', 'quicklinks', data);

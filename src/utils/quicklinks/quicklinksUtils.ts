import { readList, writeList } from './storedList';
import type { QuickLink } from './types';

export const readQuicklinks = () => readList<QuickLink>('quicklinks', 'quicklinks');
export const writeQuicklinks = (data: QuickLink[]) => writeList('quicklinks', 'quicklinks', data);

import { createPersistedStore } from '@/lib/storage/persisted';

export type FoundIcon = { url: string | null; checked: number };

export const iconState = createPersistedStore('state:icons', {
  found: {} as Record<string, FoundIcon>,
});

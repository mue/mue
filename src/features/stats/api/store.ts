import { createPersistedStore } from '@/lib/storage/persisted';

import type { StatsProgress } from '@/features/stats/api/progress';

export type StatsData = {
  'tabs-opened'?: number;
  [type: string]: Record<string, number> | number | undefined;
};

export const statsStore = createPersistedStore(
  'stats',
  {
    data: {} as StatsData,
    progress: {} as Partial<StatsProgress>,
    achievements: [] as string[],
    achievementTimestamps: {} as Record<string, number>,
  },
  { split: true },
);

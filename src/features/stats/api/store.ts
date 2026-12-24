import { createPersistedStore } from '@/lib/storage/persisted';

export type StatsData = {
  'tabs-opened'?: number;
  [type: string]: Record<string, number> | number | undefined;
};

export const statsStore = createPersistedStore(
  'stats',
  {
    data: {} as StatsData,
    achievements: [] as string[],
    achievementTimestamps: {} as Record<string, number>,
  },
  { split: true },
);

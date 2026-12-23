export type StatsProgress = {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  streak: { current: number; highest: number };
  lastActive?: string;
};

const BASE_XP = 100;
const SCALING = 1.2;
const SOFT_CAP = 50;
const EVENT_XP: Record<string, number> = { 'tab-load': 5, setting: 1, 'marketplace:install': 20 };

export function xpForLevel(level: number) {
  if (level <= SOFT_CAP) {
    return Math.floor(BASE_XP * SCALING ** (level - 1));
  }

  return Math.floor(BASE_XP * SCALING ** (SOFT_CAP - 1) + BASE_XP * (level - SOFT_CAP) * 0.5);
}

export const initialProgress = (): StatsProgress => {
  return {
    level: 1,
    totalXp: 0,
    currentLevelXp: 0,
    nextLevelXp: xpForLevel(1),
    streak: { current: 0, highest: 0 },
  };
};

export function xpForEvent(type: string, name: string, streak: number) {
  const base = EVENT_XP[`${type}:${name}`] ?? EVENT_XP[type] ?? 10;

  return Math.round(base * (1 + streak * 0.1));
}

const dayKey = (date: Date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export function updateStreak(progress: StatsProgress, now: Date): StatsProgress {
  const today = dayKey(now);

  if (progress.lastActive === today) {
    return progress;
  }

  const yesterday = new Date(now);

  yesterday.setDate(now.getDate() - 1);
  const current = progress.lastActive === dayKey(yesterday) ? progress.streak.current + 1 : 1;

  return {
    ...progress,
    lastActive: today,
    streak: { current, highest: Math.max(current, progress.streak.highest) },
  };
}

export function addXp(progress: StatsProgress, xp: number) {
  const next = {
    ...progress,
    totalXp: progress.totalXp + xp,
    currentLevelXp: progress.currentLevelXp + xp,
  };

  let levelled = false;

  while (next.currentLevelXp >= next.nextLevelXp) {
    next.currentLevelXp -= next.nextLevelXp;
    next.level += 1;
    next.nextLevelXp = xpForLevel(next.level);
    levelled = true;
  }

  return { progress: next, levelled };
}

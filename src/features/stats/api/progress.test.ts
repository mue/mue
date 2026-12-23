import { describe, expect, it } from 'vitest';

import {
  addXp,
  initialProgress,
  updateStreak,
  xpForEvent,
  xpForLevel,
} from '@/features/stats/api/progress';

describe('levels and xp', () => {
  it('scales the xp needed for each level', () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(2)).toBe(120);
    expect(xpForLevel(51)).toBe(Math.floor(100 * 1.2 ** 49 + 50));
  });

  it('gives xp by event and streak', () => {
    expect(xpForEvent('tab-load', 'new-tab', 0)).toBe(5);
    expect(xpForEvent('setting', 'theme-dark', 0)).toBe(1);
    expect(xpForEvent('marketplace', 'install', 0)).toBe(20);
    expect(xpForEvent('feature', 'search', 5)).toBe(15);
  });

  it('carries leftover xp into the next level', () => {
    const { progress, levelled } = addXp(initialProgress(), 230);

    expect(levelled).toBe(true);

    expect(progress).toMatchObject({
      level: 3,
      currentLevelXp: 10,
      nextLevelXp: 144,
      totalXp: 230,
    });
  });
});

describe('streaks', () => {
  it('counts consecutive days and resets after a gap', () => {
    let progress = updateStreak(initialProgress(), new Date(2026, 0, 1, 9));

    progress = updateStreak(progress, new Date(2026, 0, 1, 20));
    expect(progress.streak).toEqual({ current: 1, highest: 1 });
    progress = updateStreak(progress, new Date(2026, 0, 2));
    progress = updateStreak(progress, new Date(2026, 0, 3));
    expect(progress.streak).toEqual({ current: 3, highest: 3 });
    progress = updateStreak(progress, new Date(2026, 0, 5));
    expect(progress.streak).toEqual({ current: 1, highest: 3 });
  });
});

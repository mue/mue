import { cn } from 'cn';
import { LockIcon, TrophyIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';

import {
  achievementText,
  checkAchievements,
  type CheckedAchievement,
} from '@/features/stats/api/achievements';
import { statsStore } from '@/features/stats/api/store';

function Progress({ name, count, total }: { name: string; count: number; total: number }) {
  const t = useT();
  const locale = useNumberLocale();

  const label = t('stats.settings.achievement_progress', {
    current: formatNumber(count, locale),
    total: formatNumber(total, locale),
  });

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        aria-valuetext={label}
        className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${(count / total) * 100}%` }}
        />
      </div>

      <span aria-hidden className="text-[13px] text-muted-foreground tabular-nums">
        {label}
      </span>
    </div>
  );
}

function Achievement({ id, condition, achieved, timestamp, count }: CheckedAchievement) {
  const t = useT();
  const language = useLanguage();
  const { name, description } = achievementText(id);

  const Icon = achieved ? TrophyIcon : LockIcon;

  return (
    <li className="flex gap-3.5 bg-card p-4">
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-[18px]',
          achieved ? 'text-brand-ink' : 'text-muted-foreground',
        )}
      >
        <Icon aria-hidden />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[14px] font-medium">{name}</span>
        <span className="text-[13px] text-muted-foreground">{description}</span>

        {achieved ? (
          <span className="mt-0.5 text-[13px] font-medium text-brand-ink">
            {timestamp
              ? t('stats.settings.achieved_on', {
                  date: new Date(timestamp).toLocaleDateString(language, { dateStyle: 'medium' }),
                })
              : t('stats.settings.achieved')}
          </span>
        ) : (
          <Progress name={name} count={count} total={condition.amount} />
        )}
      </div>
    </li>
  );
}

export function Achievements() {
  const t = useT();
  const stats = useStore(statsStore, (state) => state.data);

  const achievements = checkAchievements(stats);
  const unlocked = achievements.filter(({ achieved }) => achieved);

  const locked = achievements
    .filter(({ achieved }) => !achieved)
    .toSorted((a, b) => b.count / b.condition.amount - a.count / a.condition.amount);

  return (
    <Group
      title={t('stats.settings.achievements')}
      description={
        locked.length > 0
          ? t('stats.settings.achievements_unlocked', {
              unlocked: unlocked.length,
              total: achievements.length,
            })
          : t('stats.settings.all_unlocked')
      }
    >
      <ul className="m-0 grid list-none grid-cols-2 gap-px overflow-hidden rounded-[12px] bg-border p-0 max-[900px]:grid-cols-1">
        {[...unlocked, ...locked].map((achievement) => (
          <Achievement key={achievement.id} {...achievement} />
        ))}
      </ul>
    </Group>
  );
}

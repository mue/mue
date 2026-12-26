import { cn } from 'cn';
import { LockIcon, TrophyIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { setAchievement, uiStore } from '@/lib/ui';
import { formatNumber } from '@/utils/format/format-number';

import {
  achievementText,
  checkAchievements,
  type CheckedAchievement,
} from '@/features/stats/api/achievements';
import { statsStore } from '@/features/stats/api/store';

const MARKED_FOR = 2500;

function Progress({ label, count, total }: { label: string; count: number; total: number }) {
  const t = useT();
  const locale = useNumberLocale();

  const progress = t('stats.settings.achievement_progress', {
    current: formatNumber(count, locale),
    total: formatNumber(total, locale),
  });

  return (
    <div className="mt-1.5 flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        aria-valuetext={progress}
        className="h-2 flex-1 overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-muted-foreground"
          style={{ width: `${(count / total) * 100}%` }}
        />
      </div>

      <span aria-hidden className="text-[13px] text-muted-foreground tabular-nums">
        {progress}
      </span>
    </div>
  );
}

function Achievement({ id, condition, achieved, timestamp, count }: CheckedAchievement) {
  const t = useT();
  const language = useLanguage();
  const wanted = useStore(uiStore, (state) => state.achievement === id);

  const [marked, setMarked] = useState(false);
  const row = useRef<HTMLLIElement>(null);

  const { name, description } = achievementText(id);

  const Icon = achieved ? TrophyIcon : LockIcon;

  useEffect(() => {
    if (!wanted) {
      return;
    }

    row.current?.scrollIntoView({ block: 'center' });
    row.current?.focus({ preventScroll: true });
    setMarked(true);
    setAchievement(null);
  }, [wanted]);

  useEffect(() => {
    if (!marked) {
      return;
    }

    const timer = setTimeout(() => setMarked(false), MARKED_FOR);

    return () => clearTimeout(timer);
  }, [marked]);

  return (
    <li
      ref={row}
      tabIndex={-1}
      className={cn(
        'flex gap-3.5 p-4 ring-2 outline-none ring-inset transition-shadow duration-500 motion-reduce:transition-none',
        achieved ? 'bg-card' : 'bg-muted dark:bg-background',
        marked ? 'ring-brand' : 'ring-transparent',
      )}
    >
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full text-[18px]',
          achieved
            ? 'bg-brand/15 text-brand-ink'
            : 'border border-dashed border-muted-foreground/50 text-muted-foreground',
        )}
      >
        <Icon aria-hidden />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('text-[14px] font-medium', !achieved && 'text-muted-foreground')}>
          {achieved ? name : t('stats.settings.locked_name')}
        </span>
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
          <Progress label={description} count={count} total={condition.amount} />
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

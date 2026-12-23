import { panel } from '@/components/classes';
import { useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';

import type { StatsProgress } from '@/features/stats/api/progress';

const card = `${panel} flex items-center gap-4 p-4`;

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function Overview({ progress }: { progress: StatsProgress }) {
  const t = useT();

  const percentage = Math.min(
    100,
    Math.floor((progress.currentLevelXp / progress.nextLevelXp) * 100),
  );

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-2.5">
      <div className={card}>
        <div className="relative grid size-16 shrink-0 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              className="stroke-secondary"
            />

            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              stroke="var(--brand)"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE}
            />
          </svg>

          <span className="text-[14px] font-semibold tabular-nums">{percentage}%</span>
        </div>

        <div className="flex flex-col gap-0.5 text-[13px]">
          <span className="text-[15px] font-semibold">
            {t('stats.settings.level', { level: progress.level })}
          </span>

          <span className="text-muted-foreground">
            {t('stats.settings.xp_to_next', {
              xp: formatNumber(Math.round(progress.nextLevelXp - progress.currentLevelXp)),
            })}
          </span>
        </div>
      </div>

      <div className={card}>
        <div className="flex flex-col gap-0.5 text-[13px]">
          <span className="text-[15px] font-semibold">{t('stats.settings.streak.title')}</span>

          <span>
            {t('stats.settings.streak.days', {
              count: progress.streak.current,
            })}
          </span>

          <span className="text-muted-foreground">
            {t('stats.settings.streak.best', {
              count: progress.streak.highest,
            })}
          </span>
        </div>
      </div>
    </div>
  );
}

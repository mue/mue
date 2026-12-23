import { useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';
import type { StatsProgress } from '@/features/stats/api/progress';

const card =
  'flex flex-row items-center gap-6 rounded-[12px] bg-modal-secondary px-8 py-6 shadow-[0_0_0_1px_var(--modal-active)]';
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
        <div className="relative grid size-24 shrink-0 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              className="stroke-modal-active"
            />
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              stroke="#d21a11"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE}
            />
          </svg>
          <span className="text-[18px] font-bold">{percentage}%</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[24px] font-bold">
            {t('modals.main.settings.sections.stats.level', { level: progress.level })}
          </span>
          <span className="text-glass-muted">
            {t('modals.main.settings.sections.stats.xp_to_next', {
              xp: formatNumber(Math.round(progress.nextLevelXp - progress.currentLevelXp)),
            })}
          </span>
        </div>
      </div>
      <div className={card}>
        <div className="flex flex-col">
          <span className="text-[24px] font-bold">
            {t('modals.main.settings.sections.stats.streak')}
          </span>
          <span>
            {t('modals.main.settings.sections.stats.streak_days', {
              count: progress.streak.current,
            })}
          </span>
          <span className="text-glass-muted">
            {t('modals.main.settings.sections.stats.streak_best', {
              count: progress.streak.highest,
            })}
          </span>
        </div>
      </div>
    </div>
  );
}

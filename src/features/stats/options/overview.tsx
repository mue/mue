import { FlameIcon } from 'lucide-react';

import { panel } from '@/components/classes';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';

import type { StatsProgress } from '@/features/stats/api/progress';

export function Overview({ progress }: { progress: StatsProgress }) {
  const t = useT();
  const locale = useNumberLocale();
  const { level, currentLevelXp, nextLevelXp, totalXp, streak } = progress;

  const title = t('stats.settings.level', { level });
  const percentage = Math.min(100, (currentLevelXp / nextLevelXp) * 100);

  return (
    <div
      className={`${panel} grid grid-cols-[2fr_1fr] divide-x divide-border max-[900px]:grid-cols-1 max-[900px]:divide-x-0 max-[900px]:divide-y rtl:divide-x-reverse`}
    >
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[22px] leading-none font-bold tracking-[-0.02em]">{title}</span>

          <span className="text-[13px] text-muted-foreground">
            {t('stats.settings.total_xp')}: {formatNumber(totalXp, locale)}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={nextLevelXp}
          aria-valuenow={currentLevelXp}
          className="h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${percentage}%` }} />
        </div>

        <span className="text-[13px] text-muted-foreground">
          {t('stats.settings.xp_to_next', {
            xp: formatNumber(Math.round(nextLevelXp - currentLevelXp), locale),
          })}
        </span>
      </div>

      <div className="flex items-center gap-3.5 p-5">
        <FlameIcon aria-hidden className="shrink-0 text-[26px] text-brand-ink" />

        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold">
            {t('stats.settings.streak.days', { count: streak.current })}
          </span>

          <span className="text-[13px] text-muted-foreground">
            {t('stats.settings.streak.best', { count: streak.highest })}
          </span>
        </div>
      </div>
    </div>
  );
}

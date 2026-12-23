import { Segmented } from '@mue/ui/segmented';
import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';
import { useEffect, useState } from 'react';

import { Group } from '@/components/settings/group';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';

import { getEvents, type StatsEvent } from '@/features/stats/api/history';
import type { StatsProgress } from '@/features/stats/api/progress';

const RANGES = ['today', 'yesterday', 'week', 'month', 'year'] as const;
type Range = (typeof RANGES)[number];

const FIGURES = [
  ['counters.tabs_opened', (event) => event.type === 'tab-load'],
  ['counters.backgrounds_favourited', (event) => event.name === 'background-favourite'],
  ['counters.backgrounds_downloaded', (event) => event.name === 'background-download'],
  ['counters.quotes_favourited', (event) => event.name === 'quote-favourite'],
  ['counters.quicklinks_added', (event) => event.name === 'quicklink-add'],
  ['counters.settings_changed', (event) => event.type === 'setting'],
  [
    'counters.addons_installed',
    (event) => event.type === 'marketplace' && event.name === 'install',
  ],
] as const satisfies readonly (readonly [string, (event: StatsEvent) => boolean])[];

function rangeBounds(range: Range, now = new Date()): [number, number] {
  const start = new Date(now);

  start.setHours(0, 0, 0, 0);

  switch (range) {
    case 'today':
      return [start.getTime(), now.getTime()];
    case 'yesterday': {
      const end = start.getTime() - 1;

      start.setDate(start.getDate() - 1);
      return [start.getTime(), end];
    }
    case 'week':
      return [now.getTime() - 7 * 24 * 60 * 60 * 1000, now.getTime()];
    case 'month': {
      const from = new Date(now);

      from.setMonth(from.getMonth() - 1);
      return [from.getTime(), now.getTime()];
    }
    default: {
      const from = new Date(now);

      from.setFullYear(from.getFullYear() - 1);
      return [from.getTime(), now.getTime()];
    }
  }
}

const HOUR_LABELS = [0, 6, 12, 18, 23];

function HourChart({ events }: { events: StatsEvent[] }) {
  const t = useT();
  const counts = Array.from({ length: 24 }, () => 0);

  for (const event of events) {
    counts[new Date(event.timestamp).getHours()]! += 1;
  }

  const max = Math.max(...counts);

  if (max === 0) {
    return (
      <div className="grid h-[188px] place-items-center text-[14px] text-muted-foreground">
        {t('stats.settings.activity.empty')}
      </div>
    );
  }

  return (
    <figure aria-label={t('stats.settings.activity.chart')} className="m-0 px-5 pt-5 pb-4">
      <ul className="relative m-0 flex h-[140px] list-none items-end border-0 border-b border-solid border-border p-0">
        {counts.map((count, hour) => {
          const label = t('stats.settings.activity.hour', { hour, count });

          return (
            <Tooltip key={hour} label={label} side="top">
              <li className="group/bar flex h-full flex-1 items-end justify-center">
                <span className="sr-only">{label}</span>

                <span
                  aria-hidden
                  className={cn(
                    'w-[62%] max-w-6 transition-[height,filter] duration-300 ease-out-expo group-hover/bar:brightness-115 motion-reduce:transition-none',
                    count ? 'min-h-1 rounded-t-[4px] bg-brand' : 'h-0.5 bg-secondary',
                  )}
                  style={count ? { height: `${(count / max) * 100}%` } : undefined}
                />
              </li>
            </Tooltip>
          );
        })}
      </ul>

      <div aria-hidden className="mt-2 flex text-[12px] text-muted-foreground tabular-nums">
        {counts.map((_, hour) => (
          <span key={hour} className="flex w-0 flex-1 justify-center whitespace-nowrap">
            {HOUR_LABELS.includes(hour) && `${String(hour).padStart(2, '0')}:00`}
          </span>
        ))}
      </div>
    </figure>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  const locale = useNumberLocale();

  return (
    <div className="flex flex-col gap-1 bg-card px-5 py-4">
      <span className="text-[20px] leading-none font-semibold">{formatNumber(value, locale)}</span>
      <span className="text-[13px] leading-tight text-muted-foreground">{label}</span>
    </div>
  );
}

export function Dashboard({ progress }: { progress: StatsProgress }) {
  const t = useT();

  const [range, setRange] = useState<Range>('week');
  const [events, setEvents] = useState<StatsEvent[]>([]);

  useEffect(() => {
    let current = true;

    getEvents(...rangeBounds(range))
      .then((list) => current && setEvents(list))
      .catch(() => current && setEvents([]));

    return () => {
      current = false;
    };
  }, [range, progress.totalXp]);

  const xp = events.reduce((total, event) => total + event.xp, 0);

  return (
    <Group
      title={t('stats.settings.activity.title')}
      action={
        <Segmented
          label={t('stats.settings.activity.title')}
          value={range}
          onChange={setRange}
          options={RANGES.map((value) => ({
            value,
            label: t(`stats.settings.range.options.${value}`),
          }))}
        />
      }
    >
      <HourChart events={events} />

      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-b-[12px] bg-border max-[1000px]:grid-cols-2">
        <Figure label={t('stats.settings.xp_earned')} value={xp} />

        {FIGURES.map(([key, matches]) => (
          <Figure
            key={key}
            label={t(`stats.settings.${key}`)}
            value={events.filter(matches).length}
          />
        ))}
      </div>
    </Group>
  );
}

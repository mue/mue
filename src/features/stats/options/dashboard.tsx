import { useEffect, useState } from 'react';
import { cn } from 'cn';
import { useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format-number';
import { getEvents, type StatsEvent } from '@/features/stats/api/event-log';
import type { StatsProgress } from '@/features/stats/api/progress';

const RANGES = ['today', 'yesterday', 'week', 'month', 'year'] as const;
type Range = (typeof RANGES)[number];

const CENTER = 250;
const RADIUS = 200;
const INNER = 30;

const FIGURES = [
  ['sections.tabs_opened', (event) => event.type === 'tab-load'],
  ['sections.backgrounds_favourited', (event) => event.name === 'background-favourite'],
  ['sections.backgrounds_downloaded', (event) => event.name === 'background-download'],
  ['sections.quotes_favourited', (event) => event.name === 'quote-favourite'],
  ['sections.quicklinks_added', (event) => event.name === 'quicklink-add'],
  ['sections.settings_changed', (event) => event.type === 'setting'],
  [
    'sections.addons_installed',
    (event) => event.type === 'marketplace' && event.name === 'install',
  ],
] as const satisfies readonly (readonly [string, (event: StatsEvent) => boolean])[];

export function rangeBounds(range: Range, now = new Date()): [number, number] {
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

const point = (angle: number, radius: number) =>
  [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius] as const;

function HourChart({ events }: { events: StatsEvent[] }) {
  const t = useT();
  const counts = Array.from({ length: 24 }, () => 0);
  for (const event of events) counts[new Date(event.timestamp).getHours()]! += 1;
  const max = Math.max(1, ...counts);

  return (
    <svg
      viewBox="-30 -30 560 560"
      role="img"
      aria-label={t('modals.main.settings.sections.stats.activity_chart')}
      className="w-full max-w-[400px]"
    >
      <circle cx={CENTER} cy={CENTER} r={INNER} className="fill-modal-active" />
      {counts.map((count, hour) => {
        const angle = ((hour * 15 - 90) * Math.PI) / 180;
        const next = (((hour + 1) * 15 - 90) * Math.PI) / 180;
        const [spokeX, spokeY] = point(angle, RADIUS);
        const [labelX, labelY] = point(((hour * 15 + 7.5 - 90) * Math.PI) / 180, RADIUS + 20);
        const outer = INNER + ((RADIUS - INNER) * count) / max;
        const [x1, y1] = point(angle, INNER);
        const [x2, y2] = point(angle, outer);
        const [x3, y3] = point(next, outer);
        const [x4, y4] = point(next, INNER);
        return (
          <g key={hour}>
            <line
              x1={CENTER}
              y1={CENTER}
              x2={spokeX}
              y2={spokeY}
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <text
              x={labelX}
              y={labelY}
              fill="currentColor"
              fontSize="14"
              textAnchor="middle"
              dominantBaseline="middle"
              opacity={0.7}
            >
              {hour}
            </text>
            {count > 0 && (
              <path
                d={`M ${x1} ${y1} L ${x2} ${y2} A ${outer} ${outer} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${INNER} ${INNER} 0 0 0 ${x1} ${y1} Z`}
                fill="#d21a11"
              >
                <title>
                  {t('modals.main.settings.sections.stats.activity_hour', { hour, count })}
                </title>
              </path>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-[28px]">{formatNumber(value)}</span>
      <span className="text-[12px] leading-tight text-glass-muted lowercase">{label}</span>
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-row flex-wrap items-center justify-between gap-2.5">
        <span className="text-[24px] font-semibold">
          {t('modals.main.settings.sections.stats.activity')}
        </span>
        <div className="flex flex-row gap-1">
          {RANGES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
              className={cn(
                'cursor-pointer rounded-[8px] border-0 px-4 py-2 text-inherit transition-colors [font:inherit]',
                range === value
                  ? 'bg-glass-foreground text-modal!'
                  : 'bg-modal-secondary hover:bg-modal-active',
              )}
            >
              {t(`modals.main.settings.sections.stats.ranges.${value}`)}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-center gap-5">
        <div className="flex justify-center">
          <HourChart events={events} />
        </div>
        <div className="grid grid-cols-2 gap-8 rounded-[12px] bg-modal-secondary p-8 shadow-[0_0_0_1px_var(--modal-active)]">
          <Figure label={t('modals.main.settings.sections.stats.xp_earned')} value={xp} />
          {FIGURES.map(([key, matches]) => (
            <Figure
              key={key}
              label={t(`modals.main.settings.sections.stats.${key}`)}
              value={events.filter(matches).length}
            />
          ))}
          <Figure
            label={t('modals.main.settings.sections.stats.total_xp')}
            value={progress.totalXp}
          />
        </div>
      </div>
    </div>
  );
}

import { Segmented } from '@mue/ui/segmented';
import { Tooltip } from '@mue/ui/tooltip';
import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { useDeferredValue, useState } from 'react';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useLanguage, useT } from '@/lib/i18n';
import { formatNumber } from '@/utils/format/format-number';

import { periodEdges, type Range, RANGES } from '@/features/stats/api/activity';
import { countEvents } from '@/features/stats/api/history';
import { statsStore } from '@/features/stats/api/store';

const FIGURES = [
  ['searches', 'feature', ['search', 'voice-search']],
  ['backgrounds_favourited', 'feature', ['background-favourite']],
  ['backgrounds_downloaded', 'feature', ['background-download']],
  ['quotes_favourited', 'feature', ['quote-favourite']],
  ['quicklinks_added', 'feature', ['quicklink-add']],
  ['addons_installed', 'marketplace', ['install']],
] as const;

type PeriodFormat = {
  axis: Intl.DateTimeFormatOptions;
  full: Intl.DateTimeFormatOptions;
  labelEvery: number;
};

const FORMATS: Record<Range, PeriodFormat> = {
  today: { axis: { timeStyle: 'short' }, full: { timeStyle: 'short' }, labelEvery: 6 },
  week: {
    axis: { weekday: 'short' },
    full: { weekday: 'long', day: 'numeric', month: 'long' },
    labelEvery: 1,
  },
  month: {
    axis: { day: 'numeric', month: 'short' },
    full: { weekday: 'long', day: 'numeric', month: 'long' },
    labelEvery: 7,
  },
  year: { axis: { month: 'short' }, full: { month: 'long', year: 'numeric' }, labelEvery: 1 },
};

type ChartProps = { range: Range; edges: number[]; counts: number[] };

function TabsChart({ range, edges, counts }: ChartProps) {
  const t = useT();
  const language = useLanguage();

  const { axis, full, labelEvery } = FORMATS[range];
  const axisFormat = new Intl.DateTimeFormat(language, axis);
  const fullFormat = new Intl.DateTimeFormat(language, full);

  const max = Math.max(...counts);

  if (max === 0) {
    return (
      <div className="grid h-[168px] place-items-center text-[14px] text-muted-foreground">
        {t('stats.settings.activity.empty')}
      </div>
    );
  }

  return (
    <figure aria-label={t('stats.settings.activity.chart')} className="m-0">
      <ul className="relative m-0 flex h-[140px] list-none items-end border-0 border-b border-solid border-border p-0">
        {counts.map((count, index) => {
          const period = fullFormat.format(edges[index]);
          const label = t('stats.settings.activity.period', { period, count });

          return (
            <Tooltip key={index} label={label} side="top">
              <li className="group/bar flex h-full flex-1 items-end justify-center">
                <span className="sr-only">{label}</span>

                <span
                  aria-hidden
                  className={cn(
                    'w-[62%] max-w-10 transition-[height,filter] duration-300 ease-out-expo group-hover/bar:brightness-115 motion-reduce:transition-none',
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
        {counts.map((_, index) => (
          <span key={index} className="flex w-0 flex-1 justify-center whitespace-nowrap">
            {index % labelEvery === 0 && axisFormat.format(edges[index])}
          </span>
        ))}
      </div>
    </figure>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  const locale = useNumberLocale();

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[20px] leading-none font-semibold">{formatNumber(value, locale)}</span>
      <span className="text-[13px] leading-tight text-muted-foreground">{label}</span>
    </div>
  );
}

const sum = (counts: number[]) => counts.reduce((total, count) => total + count, 0);

async function loadActivity(range: Range) {
  const edges = periodEdges(range);
  const whole = [edges[0]!, edges.at(-1)!];

  const count = (type: string, name: string, within: number[]) => {
    return countEvents(type, name, within).catch(() => within.slice(1).map(() => 0));
  };

  const [tabs, ...figures] = await Promise.all([
    count('tab-load', 'new-tab', edges),
    ...FIGURES.map(async ([, type, names]) => {
      const counts = await Promise.all(names.map((name) => count(type, name, whole)));

      return sum(counts.flat());
    }),
  ]);

  return { range, edges, tabs, figures };
}

function useActivity(range: Range) {
  const stats = useStore(statsStore, (state) => state.data);

  const shownRange = useDeferredValue(range);
  const shownStats = useDeferredValue(stats);

  const { data } = useSuspenseQuery({
    queryKey: ['stats-activity', shownRange, shownStats],
    queryFn: () => loadActivity(shownRange),
    networkMode: 'always',
    gcTime: 0,
  });

  return data;
}

export function Activity() {
  const t = useT();
  const [range, setRange] = useState<Range>('week');
  const { tabs, figures, ...shown } = useActivity(range);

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
      <div className="flex flex-col gap-5 px-5 pt-5 pb-4">
        <Figure label={t('stats.settings.counters.tabs_opened')} value={sum(tabs)} />

        <TabsChart key={shown.range} {...shown} counts={tabs} />
      </div>

      <div className="grid grid-cols-3 gap-x-4 gap-y-5 p-5 max-[1000px]:grid-cols-2">
        {FIGURES.map(([key], index) => (
          <Figure key={key} label={t(`stats.settings.counters.${key}`)} value={figures[index]!} />
        ))}
      </div>
    </Group>
  );
}

import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Group } from '@/components/settings/group';
import { useLanguage, useT } from '@/lib/i18n';

import { getSessions, type Session } from '@/features/stats/api/history';

const COLUMNS = [
  ['startTime', 'start'],
  ['duration', 'duration'],
  ['eventCount', 'events'],
  ['totalXp', 'xp'],
] as const;

type Column = (typeof COLUMNS)[number][0];

function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }

  return `${seconds}s`;
}

export function Sessions({ refresh }: { refresh: unknown }) {
  const t = useT();
  const language = useLanguage();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sort, setSort] = useState<{ column: Column; ascending: boolean }>({
    column: 'startTime',
    ascending: false,
  });

  useEffect(() => {
    let current = true;

    const load = () => {
      return getSessions()
        .then((list) => current && setSessions(list))
        .catch(() => current && setSessions([]));
    };

    void load();
    const timer = setInterval(load, 30_000);

    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [refresh]);

  const started = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });

  const sorted = [...sessions].sort(
    (a, b) => (sort.ascending ? 1 : -1) * (a[sort.column] - b[sort.column]),
  );

  const toggle = (column: Column) => {
    return setSort((previous) => ({
      column,
      ascending: previous.column === column ? !previous.ascending : false,
    }));
  };

  return (
    <Group title={t('stats.settings.sessions.title')}>
      <div className="max-h-[360px] overflow-auto rounded-[12px]">
        <table className="w-full border-collapse text-start text-[14px] tabular-nums">
          <thead className="sticky top-0 bg-card">
            <tr className="border-0 border-b border-solid border-border">
              {COLUMNS.map(([column, label]) => (
                <th
                  key={column}
                  className="px-4 py-3 text-start text-[13px] font-medium text-muted-foreground"
                  aria-sort={
                    sort.column === column ? (sort.ascending ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggle(column)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border-0 bg-transparent p-0 text-inherit [font:inherit] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t(`stats.settings.sessions.${label}`)}

                    {sort.column === column &&
                      (sort.ascending ? (
                        <ArrowUpIcon aria-hidden />
                      ) : (
                        <ArrowDownIcon aria-hidden />
                      ))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  {t('stats.settings.sessions.empty')}
                </td>
              </tr>
            ) : (
              sorted.map((session) => (
                <tr key={session.tabId} className="border-0 border-t border-solid border-border">
                  <td className="px-4 py-3">{started.format(session.startTime)}</td>
                  <td className="px-4 py-3">{formatDuration(session.duration)}</td>
                  <td className="px-4 py-3">{session.eventCount}</td>
                  <td className="px-4 py-3">{session.totalXp}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Group>
  );
}

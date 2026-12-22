import { useEffect, useState } from 'react';
import { MdArrowDownward, MdArrowUpward } from 'react-icons/md';
import { useT } from 'contexts';
import { getSessions, type Session } from '../api/eventLog';

const section = 'modals.main.settings.sections.stats.sessions';
const COLUMNS = [
  ['startTime', 'start'],
  ['duration', 'duration'],
  ['eventCount', 'events'],
  ['totalXp', 'xp'],
] as const;
type Column = (typeof COLUMNS)[number][0];

export function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export function Sessions({ refresh }: { refresh: unknown }) {
  const t = useT();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sort, setSort] = useState<{ column: Column; ascending: boolean }>({
    column: 'startTime',
    ascending: false,
  });

  useEffect(() => {
    let current = true;
    const load = () =>
      getSessions()
        .then((list) => current && setSessions(list))
        .catch(() => current && setSessions([]));
    void load();
    const timer = setInterval(load, 30_000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [refresh]);

  const sorted = [...sessions].sort(
    (a, b) => (sort.ascending ? 1 : -1) * (a[sort.column] - b[sort.column]),
  );

  const toggle = (column: Column) =>
    setSort((previous) => ({
      column,
      ascending: previous.column === column ? !previous.ascending : false,
    }));

  return (
    <div className="flex flex-col gap-4">
      <span className="text-[24px] font-semibold">{t(`${section}.title`)}</span>
      <div className="max-h-[400px] w-full overflow-auto rounded-[12px] bg-modal-secondary shadow-[0_0_0_1px_var(--modal-active)]">
        <table className="mt-0! w-full border-collapse! text-left text-[14px] shadow-none! [&_td]:p-4! [&_th]:table-cell! [&_th]:p-4! [&_tr]:tracking-normal! [&_tr]:text-inherit!">
          <thead className="sticky top-0 bg-modal-secondary">
            <tr className="border-0 border-b border-solid border-modal-active">
              {COLUMNS.map(([column, label]) => (
                <th
                  key={column}
                  className="p-4"
                  aria-sort={
                    sort.column === column ? (sort.ascending ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggle(column)}
                    className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-medium text-inherit [font:inherit]"
                  >
                    {t(`${section}.${label}`)}
                    {sort.column === column &&
                      (sort.ascending ? (
                        <MdArrowUpward aria-hidden />
                      ) : (
                        <MdArrowDownward aria-hidden />
                      ))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4 text-center text-glass-muted">
                  {t(`${section}.empty`)}
                </td>
              </tr>
            ) : (
              sorted.map((session) => (
                <tr
                  key={session.tabId}
                  className="border-0 border-t border-solid border-modal-active"
                >
                  <td className="p-4">{new Date(session.startTime).toLocaleString()}</td>
                  <td className="p-4">{formatDuration(session.duration)}</td>
                  <td className="p-4">{session.eventCount}</td>
                  <td className="p-4">{session.totalXp}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

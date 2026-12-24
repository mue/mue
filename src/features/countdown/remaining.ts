type Settings = { date: string; time: string; yearly: boolean };

export type Remaining = {
  phase: 'before' | 'today' | 'after';
  target: Date;
  calendarDays: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

const DAY = 86_400_000;

const dayOf = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

const clockOf = (date: Date) => {
  return dayOf(date) + ((date.getHours() * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000;
};

const daysBetween = (from: Date, to: Date) => Math.round((dayOf(to) - dayOf(from)) / DAY);

export function parseDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);

  return year && month && day ? new Date(year, month - 1, day) : null;
}

export const formatDate = (date: Date) => {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
};

export function isRealDate(date: string) {
  const parsed = /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) ? parseDate(date) : null;

  return parsed !== null && formatDate(parsed) === date;
}

function inYear(date: Date, year: number) {
  const lastDay = new Date(year, date.getMonth() + 1, 0).getDate();

  return new Date(year, date.getMonth(), Math.min(date.getDate(), lastDay));
}

export function remaining(now: Date, { date, time, yearly }: Settings): Remaining {
  const chosen = parseDate(date);
  const [hour = 0, minute = 0] = time ? time.split(':').map(Number) : [];

  let day = chosen ?? new Date(now.getFullYear(), 0, 1);

  if (!chosen || yearly) {
    const thisYear = inYear(day, now.getFullYear());

    day = daysBetween(now, thisYear) < 0 ? inYear(day, now.getFullYear() + 1) : thisYear;
  }

  const target = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
  const calendarDays = daysBetween(now, target);
  const difference = clockOf(target) - clockOf(now);
  const seconds = Math.floor(Math.abs(difference) / 1000);

  return {
    phase: difference > 0 ? 'before' : calendarDays === 0 ? 'today' : 'after',
    target,
    calendarDays: Math.abs(calendarDays),
    days: Math.floor(seconds / 86_400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}

import { unitText } from '@/utils/format/units';

export type City = { id: string; zone: string; name: string };

const DAY = 86_400_000;

export function isTimeZone(zone: string | undefined): zone is string {
  try {
    return Boolean(zone && (zone === 'auto' || new Intl.DateTimeFormat('en', { timeZone: zone })));
  } catch {
    return false;
  }
}

export const cityName = ({ zone, name }: Pick<City, 'zone' | 'name'>) => {
  return name || zone.split('/').at(-1)!.replaceAll('_', ' ');
};

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string) {
  const existing = formatters.get(zone);

  if (existing) {
    return existing;
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: zone === 'auto' ? undefined : zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });

  formatters.set(zone, formatter);
  return formatter;
}

function wallTime(now: Date, zone: string) {
  const parts = Object.fromEntries(
    formatterFor(zone)
      .formatToParts(now)
      .map(({ type, value }) => [type, Number(value)]),
  );

  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts;

  return { date: Date.UTC(year, month - 1, day), hour, minute, second };
}

export function cityTime(now: Date, zone: string, home: string) {
  const local = wallTime(now, home);
  const there = wallTime(now, zone);
  const dayOffset = Math.round((there.date - local.date) / DAY);

  return {
    time: {
      getHours: () => there.hour,
      getMinutes: () => there.minute,
      getSeconds: () => there.second,
    },
    dayOffset,
    difference: (dayOffset * 24 + there.hour - local.hour) * 60 + there.minute - local.minute,
  };
}

export function differenceText(difference: number, language: string) {
  const total = Math.abs(difference);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  return [
    hours > 0 && unitText(hours, 'hour', language, 'narrow'),
    minutes > 0 && unitText(minutes, 'minute', language, 'narrow'),
  ]
    .filter(Boolean)
    .join(' ');
}

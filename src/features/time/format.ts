import { nth } from '@/utils/format/date';
import { formatDigits, formatPercentage } from '@/utils/format/format-number';

import type { WeekStart } from '@/features/time/settings';

export type ClockSettings = {
  timeformat: string;
  zero: boolean;
  seconds: boolean;
  locale?: string | null;
};

export type ClockParts = { hour: string; minute: string; second: string; ampm: string };

const pad = (value: number) => String(value).padStart(2, '0');

type WallTime = Pick<Date, 'getHours' | 'getMinutes' | 'getSeconds'>;

export function clockParts(
  now: WallTime,
  { timeformat, zero, seconds, locale = null }: ClockSettings,
): ClockParts {
  const digits = (value: string) => {
    return [...value].map((digit) => formatDigits(digit, locale)).join('');
  };

  const twelveHour = timeformat !== 'twentyfourhour';
  let hours = now.getHours();

  if (twelveHour) {
    hours = hours % 12 || 12;
  }

  return {
    hour: zero ? digits(pad(hours)) : formatDigits(hours, locale),
    minute: digits(pad(now.getMinutes())),
    second: seconds ? digits(pad(now.getSeconds())) : '',
    ampm: twelveHour ? (now.getHours() > 11 ? 'PM' : 'AM') : '',
  };
}

export function clockText({ hour, minute, second }: ClockParts) {
  return `${hour}:${minute}${second ? `:${second}` : ''}`;
}

export function dayPercentage(now: Date, locale: string | null) {
  return formatPercentage(now.getHours() / 24, locale);
}

export type DateSettings = {
  pattern?: string;
  dateType: string;
  datezero: boolean;
  dateFormat: string;
  shortFormat: string;
  datenth: boolean;
  dayofweek: boolean;
};

const separators: Record<string, string> = {
  dots: '.',
  dash: '-',
  gaps: ' - ',
  slashes: '/',
};

export function patternText(now: Date, pattern: string, language: string) {
  const named = (options: Intl.DateTimeFormatOptions) => now.toLocaleDateString(language, options);

  const parts: Record<string, () => string> = {
    weekday: () => named({ weekday: 'long' }),
    weekday_short: () => named({ weekday: 'short' }),
    day: () => String(now.getDate()),
    day_padded: () => pad(now.getDate()),
    month: () => named({ month: 'long' }),
    month_short: () => named({ month: 'short' }),
    month_number: () => pad(now.getMonth() + 1),
    year: () => String(now.getFullYear()),
    week: () => String(isoWeek(now)),
  };

  return pattern.replace(/\{(\w+)\}/g, (found, name: string) => {
    return Object.hasOwn(parts, name) ? parts[name]!() : found;
  });
}

export function dateText(now: Date, settings: DateSettings, language: string) {
  if (settings.dateType === 'custom') {
    return patternText(now, settings.pattern ?? '', language);
  }

  if (settings.dateType === 'short') {
    const separator = separators[settings.shortFormat];

    if (separator === undefined) {
      return undefined;
    }

    const part = (value: number) => (settings.datezero ? pad(value) : String(value));

    const day = part(now.getDate());
    const month = part(now.getMonth() + 1);
    const year = String(now.getFullYear());

    const order =
      settings.dateFormat === 'MDY'
        ? [month, day, year]
        : settings.dateFormat === 'YMD'
          ? [year, month, day]
          : [day, month, year];

    return order.join(separator);
  }

  const lang = language.split('-')[0];
  const day = settings.datenth ? nth(now.getDate(), lang) : now.getDate();
  const weekday = settings.dayofweek
    ? `, ${now.toLocaleDateString(lang, { weekday: 'long' })}`
    : '';

  const month = now.toLocaleDateString(lang, { month: 'long' });
  const year = now.getFullYear();

  if (settings.dateFormat === 'MDY') {
    return `${month} ${day}, ${year}${weekday}`;
  }

  if (settings.dateFormat === 'YMD') {
    return `${year} ${month} ${day}${weekday}`;
  }

  return `${day} ${month} ${year}${weekday}`;
}

export function isoWeek(now: Date) {
  const date = new Date(now.valueOf());

  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + 3);
  const firstThursday = date.valueOf();

  date.setMonth(0, 1);

  if (date.getDay() !== 4) {
    date.setMonth(0, 1 + ((4 - date.getDay() + 7) % 7));
  }

  return 1 + Math.ceil((firstThursday - date.valueOf()) / 604800000);
}

const DAY = 24 * 60 * 60 * 1000;

export function weekNumber(now: Date, start: WeekStart) {
  if (start === 'monday') {
    return isoWeek(now);
  }

  const firstDay = start === 'sunday' ? 0 : 6;
  const daysIntoWeek = (now.getDay() - firstDay + 7) % 7;

  const lastDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysIntoWeek + 6);
  const newYear = new Date(lastDay.getFullYear(), 0, 1);
  const days = Math.round((lastDay.valueOf() - newYear.valueOf()) / DAY);

  return Math.floor(days / 7) + 1;
}

export function weekText(label: string, week: number) {
  return label.includes('{number}') ? label.replace('{number}', String(week)) : `${label} ${week}`;
}

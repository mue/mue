type Unit = 'day' | 'hour' | 'minute' | 'second';

export function unitText(
  value: number,
  unit: Unit,
  language: string,
  unitDisplay: 'long' | 'short' | 'narrow' = 'long',
) {
  return new Intl.NumberFormat(language, { style: 'unit', unit, unitDisplay }).format(value);
}

export function unitLabel(value: number, unit: Unit, language: string) {
  return new Intl.NumberFormat(language, { style: 'unit', unit, unitDisplay: 'long' })
    .formatToParts(value)
    .filter(({ type }) => type === 'unit')
    .map((part) => part.value)
    .join('');
}

export function dayName(offset: number, language: string) {
  const name = new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(offset, 'day');

  return name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function timeAgo(time: number, now: number, language: string) {
  const elapsed = Math.max(0, now - time);
  const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto', style: 'short' });

  if (elapsed < HOUR) {
    return format.format(-Math.floor(elapsed / MINUTE), 'minute');
  }

  return elapsed < DAY
    ? format.format(-Math.floor(elapsed / HOUR), 'hour')
    : format.format(-Math.floor(elapsed / DAY), 'day');
}

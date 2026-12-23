import { convertTimezone } from '@/utils/date';
import { unitText } from '@/utils/units';

export type City = { id: string; zone: string; name: string };

const MINUTE = 60_000;

export const cityName = ({ zone, name }: Pick<City, 'zone' | 'name'>) => {
  return name || zone.split('/').at(-1)!.replaceAll('_', ' ');
};

export function cityTime(now: Date, zone: string, home: string) {
  const local = home === 'auto' ? now : convertTimezone(now, home);
  const there = convertTimezone(now, zone);

  const midnight = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const clock = (date: Date) => midnight(date) / MINUTE + date.getHours() * 60 + date.getMinutes();

  return {
    time: there,
    dayOffset: Math.round((midnight(there) - midnight(local)) / 86_400_000),
    difference: clock(there) - clock(local),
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

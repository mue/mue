import { cityName } from '@/features/time/cities';
import timezones from '@/features/time/timezones.json';

export type TimezoneItem = { value: string; text: string; note: string; alsoCalled: string };

const offsetOf = (zone: string, now: Date) => {
  try {
    const parts = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'shortOffset' })
      .formatToParts(now)
      .find(({ type }) => type === 'timeZoneName');

    return (parts?.value ?? '').replace('GMT', 'UTC').replace('-', '\u2212');
  } catch {
    return '';
  }
};

const regionOf = (zone: string) => zone.split('/').slice(0, -1).join(' / ').replaceAll('_', ' ');

export const detectedZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function timezoneItems(): TimezoneItem[] {
  const now = new Date();

  return timezones.map((zone: string) => {
    const offset = offsetOf(zone, now);

    return {
      value: zone,
      text: cityName({ zone, name: '' }),
      note: [regionOf(zone), offset === 'UTC' ? 'UTC+0' : offset].filter(Boolean).join(' \u00b7 '),
      alsoCalled: `${zone} ${zone.replaceAll('_', ' ')} ${offset.replace('\u2212', '-')} ${offset.replace('UTC', 'GMT').replace('\u2212', '-')}`,
    };
  });
}

export const automaticNote = () => cityName({ zone: detectedZone(), name: '' });

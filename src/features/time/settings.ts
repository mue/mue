import type { City } from '@/features/time/cities';
import { widgetAppearance } from '@/features/widgets/appearance';

export type WeekStart = 'monday' | 'sunday' | 'saturday';

export const timeSettings = {
  enabled: true,
  zoom: 100,
  name: '',
  type: 'digital' as 'digital' | 'analogue' | 'percentageComplete' | 'verticalClock' | 'world',
  format: 'twentyfourhour' as 'twentyfourhour' | 'twelvehour',
  timezone: 'auto',
  seconds: false,
  zeroPadded: true,
  secondHand: false,
  marks: 'none' as 'none' | 'hours' | 'all',
  round: false,
  numbers: 'none' as 'none' | 'numbers' | 'roman',
  hands: 'classic' as 'classic' | 'thin' | 'bold',
  cities: [
    { id: 'london', zone: 'Europe/London', name: '' },
    { id: 'new-york', zone: 'America/New_York', name: '' },
    { id: 'tokyo', zone: 'Asia/Tokyo', name: '' },
  ] as City[],
  worldLayout: 'list' as 'list' | 'row',
  verticalColours: { hour: '#ffffff', minute: '#ffffff', second: '#ffffff' },
  ...widgetAppearance,
};

export const dateSettings = {
  enabled: false,
  zoom: 100,
  type: 'long' as 'long' | 'short' | 'custom',
  pattern: '{weekday} {day} {month}',
  format: 'DMY',
  shortSeparator: 'dots',
  dayOfWeek: false,
  weekNumber: false,
  weekStart: 'monday' as WeekStart,
  ordinal: false,
  zeroPadded: true,
  ...widgetAppearance,
};

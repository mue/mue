import { unsetFont } from '@/features/settings/app-settings';
import type { City } from '@/features/time/cities';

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
  analogue: {
    hourHand: true,
    minuteHand: true,
    secondHand: false,
    hourMarks: false,
    minuteMarks: false,
    round: false,
  },
  cities: [
    { id: 'london', zone: 'Europe/London', name: '' },
    { id: 'new-york', zone: 'America/New_York', name: '' },
    { id: 'tokyo', zone: 'Asia/Tokyo', name: '' },
  ] as City[],
  worldLayout: 'list' as 'list' | 'row',
  verticalColours: { hour: '#ffffff', minute: '#ffffff', second: '#ffffff' },
  font: unsetFont,
  colour: '',
};

export const dateSettings = {
  enabled: false,
  zoom: 100,
  type: 'long' as 'long' | 'short',
  shortFormat: 'DMY',
  shortSeparator: 'dots',
  longFormat: 'DMY',
  dayOfWeek: false,
  weekNumber: false,
  weekStart: 'monday' as WeekStart,
  ordinal: false,
  zeroPadded: true,
};

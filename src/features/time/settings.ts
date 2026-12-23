import { unsetFont } from '@/features/settings/app-settings';

export const timeSettings = {
  enabled: true,
  zoom: 100,
  type: 'digital' as 'digital' | 'analogue' | 'percentageComplete' | 'verticalClock',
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
  ordinal: false,
  zeroPadded: true,
};

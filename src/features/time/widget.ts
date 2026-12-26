import { AlarmClockIcon, CalendarDaysIcon, GlobeIcon } from 'lucide-react';

import { isTimeZone, type City } from '@/features/time/cities';
import { dateSettings, timeSettings } from '@/features/time/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

const WORLD_TITLE = 'time.settings.world.title';

export const timeWidget = defineWidget({
  icon: AlarmClockIcon,
  title: 'time.settings.title',
  category: 'time_weather',
  boxed: ({ type }) => type !== 'analogue' && type !== 'world',
  defaults: timeSettings,
  sharing: {
    zoom: 'look',
    name: 'content',
    type: 'look',
    format: 'look',
    timezone: 'private',
    seconds: 'look',
    zeroPadded: 'look',
    secondHand: 'look',
    marks: 'look',
    round: 'look',
    numbers: 'look',
    hands: 'look',
    cities: 'content',
    worldLayout: 'look',
    verticalColours: 'look',
    ...appearanceSharing,
  },
  choices: {
    type: ['digital', 'analogue', 'percentageComplete', 'verticalClock', 'world'],
    format: ['twentyfourhour', 'twelvehour'],
    marks: ['none', 'hours', 'all'],
    numbers: ['none', 'numbers', 'roman'],
    hands: ['classic', 'thin', 'bold'],
    worldLayout: ['list', 'row'],
    ...appearanceChoices,
  },
  complete: (settings) => ({
    ...settings,
    cities: (settings.cities as Partial<City>[])
      .filter(({ zone }) => isTimeZone(zone))
      .map(({ id, zone, name = '' }, index) => ({ id: id ?? `${zone}-${index}`, zone, name })),
  }),
  variants: {
    world_clock: {
      icon: GlobeIcon,
      title: WORLD_TITLE,
      category: 'time_weather',
      place: { anchor: 'left', x: 16, y: 0 },
      settings: { type: 'world' },
    },
  },
  nameOf: ({ name }) => name,
  titleOf: ({ type }) => (type === 'world' ? WORLD_TITLE : 'time.settings.title'),
});

export const dateWidget = defineWidget({
  icon: CalendarDaysIcon,
  title: 'date.settings.title',
  sample: () => ({ dayOfWeek: true }),
  category: 'time_weather',
  boxed: true,
  defaults: dateSettings,
  sharing: {
    zoom: 'look',
    type: 'look',
    pattern: 'content',
    format: 'look',
    shortSeparator: 'look',
    dayOfWeek: 'look',
    weekNumber: 'look',
    weekStart: 'look',
    ordinal: 'look',
    zeroPadded: 'look',
    ...appearanceSharing,
  },
  choices: {
    type: ['long', 'short', 'custom'],
    format: ['DMY', 'MDY', 'YMD'],
    shortSeparator: ['dash', 'dots', 'gaps', 'slashes'],
    weekStart: ['monday', 'sunday', 'saturday'],
    ...appearanceChoices,
  },
});

import { AlarmClockIcon, CalendarDaysIcon, GlobeIcon } from 'lucide-react';

import { isTimeZone, type City } from '@/features/time/cities';
import { dateSettings, timeSettings } from '@/features/time/settings';
import { defineWidget } from '@/features/widgets/define';

const WORLD_TITLE = 'time.settings.world.title';

export const timeWidget = defineWidget({
  icon: AlarmClockIcon,
  title: 'time.settings.title',
  about: 'time.settings.about',
  category: 'time_weather',
  defaults: timeSettings,
  sharing: {
    zoom: 'look',
    name: 'content',
    type: 'look',
    format: 'look',
    timezone: 'private',
    seconds: 'look',
    zeroPadded: 'look',
    analogue: 'look',
    cities: 'content',
    worldLayout: 'look',
    verticalColours: 'look',
    font: 'look',
    colour: 'look',
  },
  choices: {
    type: ['digital', 'analogue', 'percentageComplete', 'verticalClock', 'world'],
    format: ['twentyfourhour', 'twelvehour'],
    worldLayout: ['list', 'row'],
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
      about: 'time.settings.world.about',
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
  about: 'date.settings.about',
  sample: () => ({ dayOfWeek: true }),
  category: 'time_weather',
  defaults: dateSettings,
  sharing: {
    zoom: 'look',
    type: 'look',
    shortFormat: 'look',
    shortSeparator: 'look',
    longFormat: 'look',
    dayOfWeek: 'look',
    weekNumber: 'look',
    weekStart: 'look',
    ordinal: 'look',
    zeroPadded: 'look',
  },
  choices: {
    type: ['long', 'short'],
    shortFormat: ['DMY', 'MDY', 'YMD'],
    shortSeparator: ['dash', 'dots', 'gaps', 'slashes'],
    longFormat: ['DMY', 'MDY', 'YMD'],
    weekStart: ['monday', 'sunday', 'saturday'],
  },
});

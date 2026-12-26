import { widgetAppearance } from '@/features/widgets/appearance';

export type GreetingEvent = { id?: string; name: string; month: number; date: number };

export const DEFAULT_EVENTS: GreetingEvent[] = [
  { id: 'widgets.greeting.christmas', name: 'Merry Christmas', month: 12, date: 25 },
  { id: 'widgets.greeting.newyear', name: 'Happy New Year', month: 1, date: 1 },
  { id: 'widgets.greeting.halloween', name: 'Happy Halloween', month: 10, date: 31 },
];

export const greetingSettings = {
  enabled: true,
  zoom: 100,
  name: '',
  defaultMessage: true,
  messages: { morning: '', afternoon: '', evening: '', night: '' },
  events: true,
  customEvents: DEFAULT_EVENTS,
  birthday: { enabled: false, date: '', showAge: false },
  ...widgetAppearance,
};

import type { Translate } from '@/lib/i18n';
import { nth } from '@/utils/format/date';

export type CustomEvent = { id?: string; name: string; month: number; date: number };

const builtInEvents = {
  'widgets.greeting.christmas': ['Merry Christmas', 'greeting.widget.christmas'],
  'widgets.greeting.newyear': ['Happy New Year', 'greeting.widget.newyear'],
  'widgets.greeting.halloween': ['Happy Halloween', 'greeting.widget.halloween'],
} as const;

export function eventName(event: CustomEvent, t: Translate) {
  const builtIn = builtInEvents[event.id as keyof typeof builtInEvents];

  return builtIn && event.name === builtIn[0] ? t(builtIn[1]) : event.name;
}

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type GreetingSettings = {
  defaultGreetingMessage: boolean;
  messages?: Record<TimeOfDay, string>;
  events: boolean;
  customEvents: CustomEvent[];
  greetingName: string;
  birthdayenabled: boolean;
  birthday: string;
  birthdayage: boolean;
};

function age(birth: Date, now: number) {
  return Math.abs(new Date(now - birth.getTime()).getUTCFullYear() - 1970);
}

function messageAt(hour: number, messages: GreetingSettings['messages'], t: Translate) {
  if (messages?.night && (hour >= 22 || hour < 5)) {
    return messages.night;
  }

  if (hour < 12) {
    return messages?.morning || t('greeting.widget.morning');
  }

  return hour < 18
    ? messages?.afternoon || t('greeting.widget.afternoon')
    : messages?.evening || t('greeting.widget.evening');
}

export function greetingText(
  now: Date,
  settings: GreetingSettings,
  t: Translate,
  language: string,
) {
  let message = messageAt(now.getHours(), settings.messages, t);

  if (!settings.defaultGreetingMessage) {
    message = '';
  } else if (settings.events) {
    const event = settings.customEvents.find(
      (e) => e.month - 1 === now.getMonth() && e.date === now.getDate(),
    );

    if (event) {
      message = eventName(event, t);
    }
  }

  const trimmed = settings.greetingName.trim();
  let name = trimmed ? `, ${trimmed}` : '';

  if (!settings.defaultGreetingMessage && !settings.birthdayenabled) {
    name = name.replace(',', '');
  }

  if (settings.birthdayenabled) {
    const birth = new Date(settings.birthday);

    if (birth.getDate() === now.getDate() && birth.getMonth() === now.getMonth()) {
      const years = age(birth, now.getTime());

      if (settings.birthdayage && years !== 0) {
        const [before, after] = t('greeting.widget.birthday').split(' ');

        message = `${before} ${nth(years, language.split('-')[0])} ${after}`;
      } else {
        message = t('greeting.widget.birthday');
      }
    }
  }

  return `${message}${name}`;
}

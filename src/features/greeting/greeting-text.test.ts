import { describe, expect, it } from 'vitest';

import { t } from '@/lib/i18n';

import { greetingText, type GreetingSettings } from '@/features/greeting/greeting-text';

const defaults: GreetingSettings = {
  defaultGreetingMessage: true,
  events: true,
  customEvents: [{ name: 'Merry Christmas', month: 12, date: 25 }],
  greetingName: '',
  birthdayenabled: false,
  birthday: '',
  birthdayage: false,
};

const at = (iso: string) => new Date(iso);
const text = (now: Date, settings: Partial<GreetingSettings> = {}, language = 'en-GB') => {
  return greetingText(now, { ...defaults, ...settings }, t, language);
};

describe('greetingText', () => {
  it('greets by time of day', () => {
    expect(text(at('2026-03-10T08:00'))).toBe('Good Morning');
    expect(text(at('2026-03-10T12:00'))).toBe('Good Afternoon');
    expect(text(at('2026-03-10T18:00'))).toBe('Good Evening');
  });

  it('uses greetings people wrote, and the usual ones for the rest', () => {
    const messages = { morning: 'Wakey wakey', afternoon: '', evening: '', night: 'Go to bed' };

    expect(text(at('2026-03-10T08:00'), { messages })).toBe('Wakey wakey');
    expect(text(at('2026-03-10T12:00'), { messages })).toBe('Good Afternoon');
    expect(text(at('2026-03-10T23:00'), { messages })).toBe('Go to bed');
    expect(text(at('2026-03-10T03:00'), { messages })).toBe('Go to bed');
    expect(text(at('2026-03-10T03:00'), { messages: { ...messages, night: '' } })).toBe(
      'Wakey wakey',
    );
  });

  it('appends a trimmed name', () => {
    expect(text(at('2026-03-10T08:00'), { greetingName: '  Sam ' })).toBe('Good Morning, Sam');
    expect(text(at('2026-03-10T08:00'), { greetingName: '   ' })).toBe('Good Morning');
  });

  it('shows only the name when the default message is off', () => {
    expect(
      text(at('2026-03-10T08:00'), { defaultGreetingMessage: false, greetingName: 'Sam' }),
    ).toBe(' Sam');
  });

  it('uses custom events when enabled', () => {
    expect(text(at('2026-12-25T08:00'))).toBe('Merry Christmas');
    expect(text(at('2026-12-25T08:00'), { events: false })).toBe('Good Morning');
  });

  it('wishes a happy birthday, with the age when asked', () => {
    const birthday = new Date('1990-03-10T00:00').toString();

    expect(text(at('2026-03-10T08:00'), { birthdayenabled: true, birthday })).toBe(
      'Happy Birthday',
    );

    expect(
      text(at('2026-03-10T08:00'), { birthdayenabled: true, birthday, birthdayage: true }),
    ).toBe('Happy 36th Birthday');

    expect(
      text(at('2026-03-10T08:00'), { birthdayenabled: true, birthday, birthdayage: true }, 'de_DE'),
    ).toBe('Happy 36 Birthday');

    expect(text(at('2026-03-11T08:00'), { birthdayenabled: true, birthday })).toBe('Good Morning');
  });
});

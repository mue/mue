import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { field } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { same } from '@/utils/values/same';

import { eventName } from '@/features/greeting/greeting-text';
import { DEFAULT_EVENTS, type GreetingEvent } from '@/features/greeting/settings';

const LEAP_YEAR = 2000;

const daysIn = (month: number) => new Date(LEAP_YEAR, month, 0).getDate();

const inputDate = (saved: string) => {
  const date = new Date(saved);

  if (!saved || Number.isNaN(date.getTime())) {
    return '';
  }

  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}-${String(date.getDate()).padStart(2, '0')}`;
};

function Birthday() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const enabled = useSetting('greeting.birthday.enabled');
  const saved = useSetting('greeting.birthday.date');

  const [today] = useState(() => inputDate(new Date().toString()));

  const date = t('greeting.settings.birthday.date');

  const save = (value: string) => {
    setSetting('greeting.birthday.date', value && new Date(`${value}T00:00`).toString());
  };

  return (
    <Group>
      <SwitchRow name="greeting.birthday.enabled" title={t('greeting.settings.birthday.title')} />

      {enabled && (
        <>
          <Row title={date}>
            <input
              key={saved}
              type="date"
              aria-label={date}
              defaultValue={inputDate(saved)}
              max={today}
              onBlur={(event) => save(event.target.value)}
              className={cn(field, 'w-[160px]')}
            />
          </Row>

          <SwitchRow name="greeting.birthday.showAge" title={t('greeting.settings.birthday.age')} />
        </>
      )}
    </Group>
  );
}

function Events() {
  const t = useT();
  const language = useLanguage();
  const { setSetting } = useSettingActions();
  const enabled = useSetting('greeting.events');
  const events = useSetting('greeting.customEvents');

  const list = useRef<HTMLDivElement>(null);

  const title = t('greeting.settings.events.title');
  const nameLabel = t('greeting.settings.events.name');
  const monthName = new Intl.DateTimeFormat(language, { month: 'long' });

  const months = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    text: monthName.format(new Date(LEAP_YEAR, index)),
  }));

  const save = (next: GreetingEvent[]) => setSetting('greeting.customEvents', next);

  const update = (index: number, changes: Partial<GreetingEvent>) => {
    save(events.map((event, position) => (position === index ? { ...event, ...changes } : event)));
  };

  const add = () => {
    const today = new Date();

    const event = {
      id: crypto.randomUUID(),
      name: '',
      month: today.getMonth() + 1,
      date: today.getDate(),
    };

    flushSync(() => save([...events, event]));
    list.current?.querySelector<HTMLElement>('[data-event]:last-of-type input')?.focus();
  };

  return (
    <div ref={list}>
      <Group>
        <SwitchRow name="greeting.events" title={title} />

        {enabled &&
          events.map((event, index) => (
            <div
              key={index}
              data-event
              className="flex flex-wrap items-center gap-2 py-2.5 ps-4 pe-2 in-data-compact:ps-3"
            >
              <input
                type="text"
                value={eventName(event, t)}
                aria-label={nameLabel}
                placeholder={nameLabel}
                onChange={(change) => update(index, { name: change.target.value })}
                className={cn(field, 'min-w-0 flex-1 basis-44')}
              />

              <div className="flex items-center gap-2">
                <div className="w-[72px]">
                  <Dropdown
                    fullWidth
                    label={t('greeting.settings.events.day')}
                    value={String(event.date)}
                    onChange={(date) => update(index, { date: Number(date) })}
                    items={Array.from({ length: daysIn(event.month) }, (_, day) => ({
                      value: String(day + 1),
                      text: String(day + 1),
                    }))}
                  />
                </div>

                <div className="w-[136px]">
                  <Dropdown
                    fullWidth
                    label={t('greeting.settings.events.month')}
                    value={String(event.month)}
                    onChange={(value) => {
                      const month = Number(value);

                      update(index, { month, date: Math.min(event.date, daysIn(month)) });
                    }}
                    items={months}
                  />
                </div>

                <IconButton
                  variant="ghost"
                  size="sm"
                  label={t('common.actions.remove')}
                  onClick={() => save(events.filter((_, position) => position !== index))}
                >
                  <Trash2Icon />
                </IconButton>
              </div>
            </div>
          ))}

        {enabled && (
          <div className="flex gap-2 p-3">
            <Button onClick={add} icon={<PlusIcon />} label={t('greeting.settings.events.add')} />

            {!same(events, DEFAULT_EVENTS) && (
              <Button onClick={() => save(DEFAULT_EVENTS)} label={t('common.actions.reset')} />
            )}
          </div>
        )}
      </Group>
    </div>
  );
}

export function SpecialDays() {
  const t = useT();

  return (
    <>
      <Header title={t('greeting.settings.events.page')} />
      <Birthday />
      <Events />
    </>
  );
}

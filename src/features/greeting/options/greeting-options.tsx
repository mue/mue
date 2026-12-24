import { cn } from 'cn';
import { CalendarDaysIcon, PlusIcon, Trash2Icon } from 'lucide-react';

import { field } from '@/components/classes';
import { DatePicker } from '@/components/settings/controls/date-picker';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import defaultEvents from '@/features/greeting/events.json';
import { Greeting } from '@/features/greeting/greeting';
import type { SectionProps } from '@/features/settings/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

type GreetingEvent = { id: string; name: string; month: number; date: number };

function NameRow() {
  const t = useT();
  const name = t('greeting.settings.name');

  return (
    <Row title={name} reset="greeting.name">
      <Text label={name} name="greeting.name" />
    </Row>
  );
}

export function GreetingQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();

  return (
    <>
      <NameRow />

      <Row
        title={t('greeting.settings.events.title')}
        onClick={() => onSubSectionChange('events', sectionName)}
      />
    </>
  );
}

export function GreetingOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const { setSetting } = useSettingActions();
  const events = useSetting('greeting.customEvents') as GreetingEvent[];
  const eventsEnabled = useSetting('greeting.events');
  const defaultMessage = useSetting('greeting.defaultMessage');
  const birthdayEnabled = useSetting('greeting.birthday.enabled');
  const storedBirthday = useSetting('greeting.birthday.date');

  const birthday = storedBirthday ? new Date(storedBirthday) : undefined;

  const saveEvents = (next: GreetingEvent[]) => setSetting('greeting.customEvents', next);
  const addEvent = () => {
    return saveEvents([
      ...events,
      { id: 'widgets.greeting.halloween', name: '', month: 1, date: 1 },
    ]);
  };

  const updateEvent = (index: number, changes: Partial<GreetingEvent>) => {
    return saveEvents(
      events.map((event, position) => (position === index ? { ...event, ...changes } : event)),
    );
  };

  if (currentSubSection === 'events') {
    return (
      <>
        <Header title={t('greeting.settings.events.title')} />

        <Group>
          <SwitchRow
            name="greeting.events"
            title={t('greeting.settings.events.title')}
            description={t('greeting.settings.events.enable')}
          />
        </Group>

        <Group title={t('greeting.settings.birthday.title')}>
          <SwitchRow
            name="greeting.birthday.enabled"
            title={t('greeting.settings.birthday.title')}
            description={t('greeting.settings.birthday.description')}
          />

          <Row title={t('greeting.settings.birthday.date')} inactive={!birthdayEnabled}>
            <DatePicker
              value={birthday}
              onChange={(date) => setSetting('greeting.birthday.date', date.toString())}
            />
          </Row>

          <SwitchRow
            name="greeting.birthday.showAge"
            title={t('greeting.settings.birthday.age')}
            disabled={!birthdayEnabled}
          />
        </Group>

        <Group
          title={t('greeting.settings.events.custom')}
          inactive={!eventsEnabled}
          action={
            <div className="flex gap-2">
              <Button onClick={() => saveEvents(defaultEvents)} label={t('common.actions.reset')} />

              <Button
                onClick={addEvent}
                icon={<PlusIcon />}
                label={t('greeting.settings.events.add')}
              />
            </div>
          }
        >
          {events.length === 0 ? (
            <EmptyState
              icon={<CalendarDaysIcon />}
              title={t('greeting.settings.events.empty.title')}
              description={t('greeting.settings.events.empty.description')}
            />
          ) : (
            events.map((event, index) => (
              <div key={index} className="flex flex-wrap items-center gap-2 p-3">
                <input
                  type="text"
                  value={event.name}
                  aria-label={t('greeting.settings.events.name')}
                  placeholder={t('greeting.settings.events.name')}
                  onChange={(change) => updateEvent(index, { name: change.target.value })}
                  className={cn(field, 'min-w-0 flex-1 basis-40')}
                />

                <DatePicker
                  value={new Date(2000, event.month - 1, event.date)}
                  hideYear
                  onChange={(date) =>
                    updateEvent(index, { month: date.getMonth() + 1, date: date.getDate() })
                  }
                />

                <Button
                  type="icon"
                  onClick={() => saveEvents(events.filter((_, position) => position !== index))}
                  icon={<Trash2Icon />}
                  tooltipTitle={t('common.actions.remove')}
                />
              </div>
            ))
          )}
        </Group>
      </>
    );
  }

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="greeting.enabled">
        <Greeting preview />
      </WidgetPreview>

      <PreferencesWrapper setting="greeting.enabled">
        <Group>
          <NameRow />

          <SwitchRow
            name="greeting.defaultMessage"
            title={t('greeting.settings.default_message')}
          />

          <Row
            title={t('greeting.settings.events.title')}
            description={t('greeting.settings.events.description')}
            onClick={() => onSubSectionChange('events', sectionName)}
          />

          <ZoomRow name="greeting.zoom" />
        </Group>

        <Group title={t('greeting.settings.messages.title')} inactive={!defaultMessage}>
          {(['morning', 'afternoon', 'evening', 'night'] as const).map((time) => {
            const title = t(`greeting.settings.messages.${time}`);

            return (
              <Row key={time} title={title} reset={`greeting.messages.${time}`}>
                <Text
                  label={title}
                  name={`greeting.messages.${time}`}
                  placeholder={t(`greeting.widget.${time === 'night' ? 'evening' : time}`)}
                />
              </Row>
            );
          })}
        </Group>

        <WidgetAppearance widget="greeting" />
      </PreferencesWrapper>
    </>
  );
}

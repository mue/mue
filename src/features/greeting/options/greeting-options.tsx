import { cn } from 'cn';
import { CalendarDaysIcon, CircleXIcon, PlusIcon, RefreshCwIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Checkbox } from '@/components/settings/controls/checkbox';
import { DatePicker } from '@/components/settings/controls/date-picker';
import { Switch } from '@/components/settings/controls/switch';
import { Text } from '@/components/settings/controls/text';
import { Header } from '@/components/settings/header';
import { ListCard } from '@/components/settings/list-card';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Section } from '@/components/settings/section';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { AppearanceSection, WidgetAppearance } from '@/components/settings/widget-appearance';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import defaultEvents from '@/features/greeting/events.json';
import { Greeting } from '@/features/greeting/greeting';
import type { SectionProps } from '@/features/settings/settings';

type GreetingEvent = { id: string; name: string; month: number; date: number };

export function GreetingOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const events = useSetting('greeting.customEvents') as GreetingEvent[];
  const eventsEnabled = useSetting('greeting.events');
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

  const addButton = (label: string) => {
    return <Button type="settings" onClick={addEvent} icon={<PlusIcon />} label={label} />;
  };

  if (currentSubSection === 'events') {
    return (
      <>
        <Header
          title={t('greeting.settings.title')}
          secondaryTitle={t('greeting.settings.events.title')}
          report={false}
        />

        <Row>
          <Content
            title={t('greeting.settings.events.title')}
            subtitle={t('greeting.settings.events.enable')}
          />

          <Action>
            <Checkbox name="greeting.events" text={t('greeting.settings.events.title')} />
          </Action>
        </Row>

        <Row>
          <Content
            title={t('greeting.settings.birthday.title')}
            subtitle={t('greeting.settings.birthday.description')}
          />

          <Action>
            <Switch name="greeting.birthday.enabled" text={t('settings.controls.enabled')} />

            <div
              className={cn(
                'transition duration-400 ease-in-out',
                !birthdayEnabled && 'pointer-events-none opacity-50',
              )}
            >
              <Checkbox
                name="greeting.birthday.showAge"
                text={t('greeting.settings.birthday.age')}
              />

              <p className="me-auto">{t('greeting.settings.birthday.date')}</p>

              <DatePicker
                value={birthday}
                onChange={(date) => setSetting('greeting.birthday.date', date.toString())}
              />
            </div>
          </Action>
        </Row>

        <div
          className={cn(
            'transition duration-400 ease-in-out',
            !eventsEnabled && 'pointer-events-none opacity-50',
          )}
        >
          <Row final>
            <Content title={t('greeting.settings.events.custom')} />

            <Action>
              <div className="flex flex-row items-center justify-center gap-5">
                <Button
                  type="settings"
                  onClick={() => {
                    saveEvents(defaultEvents);
                    toast(t('toasts.reset'));
                  }}
                  icon={<RefreshCwIcon />}
                  label={t('common.actions.reset')}
                />

                {addButton(t('common.actions.add'))}
              </div>
            </Action>
          </Row>

          <div className="flex flex-col gap-2 pb-[50px]">
            {events.map((event, index) => (
              <ListCard
                key={index}
                icon={<CalendarDaysIcon />}
                label={t('greeting.settings.events.name')}
                action={
                  <>
                    <DatePicker
                      value={new Date(2000, event.month - 1, event.date)}
                      hideYear
                      className="flex [&>div]:gap-[25px]"
                      onChange={(date) =>
                        updateEvent(index, { month: date.getMonth() + 1, date: date.getDate() })
                      }
                    />

                    <Button
                      type="settings"
                      onClick={() => saveEvents(events.filter((_, position) => position !== index))}
                      icon={<CircleXIcon />}
                      label={t('common.actions.remove')}
                    />
                  </>
                }
              >
                <input
                  type="text"
                  value={event.name}
                  placeholder={t('greeting.settings.events.name')}
                  onChange={(change) => updateEvent(index, { name: change.target.value })}
                  className="h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 font-[inherit] text-[16px] text-glass-foreground outline-none transition duration-200 placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground"
                />
              </ListCard>
            ))}
          </div>

          {events.length === 0 && (
            <EmptyState
              icon={<CalendarDaysIcon />}
              title={t('greeting.settings.events.empty.title')}
              description={t('greeting.settings.events.empty.description')}
            >
              {addButton(t('greeting.settings.events.add'))}
            </EmptyState>
          )}
        </div>
      </>
    );
  }

  if (currentSubSection === 'appearance') {
    return <WidgetAppearance widget="greeting" />;
  }

  return (
    <>
      <Header
        title={t('greeting.settings.title')}
        setting="greeting.enabled"
        element=".greeting"
        visibilityToggle
      />

      <WidgetPreview setting="greeting.enabled">
        <Greeting preview />
      </WidgetPreview>

      <PreferencesWrapper setting="greeting.enabled" zoomSetting="greeting.zoom" visibilityToggle>
        <Row final>
          <Content
            title={t('settings.controls.additional_settings')}
            subtitle={t('greeting.settings.description')}
          />

          <Action>
            <Checkbox
              name="greeting.defaultMessage"
              text={t('greeting.settings.default_message')}
            />

            <Text title={t('greeting.settings.name')} name="greeting.name" />
          </Action>
        </Row>

        <AppearanceSection
          widget="greeting"
          onOpen={() => onSubSectionChange('appearance', sectionName)}
        />

        <Section
          title={t('greeting.settings.events.title')}
          subtitle={t('greeting.settings.events.description')}
          onClick={() => onSubSectionChange('events', sectionName)}
          icon={<CalendarDaysIcon />}
        />
      </PreferencesWrapper>
    </>
  );
}

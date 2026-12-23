import { MdAdd, MdCancel, MdEventNote, MdPalette, MdRefresh } from 'react-icons/md';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Switch } from '@/components/settings/controls/switch';
import { Text } from '@/components/settings/controls/text';
import { DatePicker } from '@/components/settings/controls/date-picker';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import { WidgetPreview } from '@/components/settings/preview';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, setSetting, useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import defaultEvents from '@/features/greeting/events.json';
import { Greeting } from '@/features/greeting/greeting';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

type GreetingEvent = { id: string; name: string; month: number; date: number };

const section = 'modals.main.settings.sections.greeting';
const badge =
  'flex rounded-full bg-[linear-gradient(#fff,#ddd)] p-[15px] text-[25px] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function GreetingOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const events = useSetting('customEvents') as GreetingEvent[];
  const eventsEnabled = useSetting('events');
  const birthdayEnabled = useSetting('birthdayenabled');
  const storedBirthday = useSetting('birthday');
  const birthday = storedBirthday ? new Date(storedBirthday) : new Date();

  const saveEvents = (next: GreetingEvent[]) => setSetting('customEvents', next);
  const addEvent = () =>
    saveEvents([...events, { id: 'widgets.greeting.halloween', name: '', month: 1, date: 1 }]);
  const updateEvent = (index: number, changes: Partial<GreetingEvent>) =>
    saveEvents(
      events.map((event, position) => (position === index ? { ...event, ...changes } : event)),
    );

  const resetAppearance = () => {
    localStorage.removeItem('greetingFont');
    localStorage.removeItem('greetingFontStyle');
    setRawSetting('greetingFontWeight', '700');
    setRawSetting('greetingColor', '#ffffff');
    EventBus.emit('refresh', 'greeting');
    toast(t('toasts.reset'));
  };

  const resetButton = (stop: boolean) => (
    <Button
      type="settings"
      onClick={(event) => {
        if (stop) event.stopPropagation();
        resetAppearance();
      }}
      icon={<MdRefresh />}
      label={t('modals.main.settings.buttons.reset')}
    />
  );

  const addButton = (label: string) => (
    <Button type="settings" onClick={addEvent} icon={<MdAdd />} label={label} />
  );

  if (currentSubSection === 'events') {
    return (
      <>
        <Header
          title={t(`${section}.title`)}
          secondaryTitle={t(`${section}.events.title`)}
          report={false}
        />
        <Row>
          <Content title={t(`${section}.events`)} subtitle={t(`${section}.enable_events`)} />
          <Action>
            <Checkbox name="events" text={t(`${section}.events`)} category="greeting" />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${section}.birthday`)} subtitle={t(`${section}.birthday_subtitle`)} />
          <Action>
            <Switch
              name="birthdayenabled"
              text={t('modals.main.settings.enabled')}
              category="greeting"
            />
            <div
              className={cn(
                'transition duration-400 ease-in-out',
                !birthdayEnabled && 'pointer-events-none opacity-50',
              )}
            >
              <Checkbox
                name="birthdayage"
                text={t(`${section}.birthday_age`)}
                category="greeting"
              />
              <p className="me-auto">{t(`${section}.birthday_date`)}</p>
              <DatePicker
                value={birthday}
                onChange={(date) => setSetting('birthday', date.toString())}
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
            <Content title={t(`${section}.custom`)} />
            <Action>
              <div className="flex flex-row items-center justify-center gap-5">
                <Button
                  type="settings"
                  onClick={() => {
                    saveEvents(defaultEvents);
                    toast(t('toasts.reset'));
                  }}
                  icon={<MdRefresh />}
                  label={t('modals.main.settings.buttons.reset')}
                />
                {addButton(t('widgets.quicklinks.add'))}
              </div>
            </Action>
          </Row>
          <div className="flex flex-col gap-2 pb-[50px]">
            {events.map((event, index) => (
              <div
                key={index}
                className="flex flex-row items-center justify-between gap-3 rounded-[12px] border border-solid border-white/3 bg-modal p-2.5 shadow-[0_0_0_1px_var(--modal-active)]"
              >
                <div className="flex grow flex-row items-center gap-[25px]">
                  <div className={badge}>
                    <MdEventNote />
                  </div>
                  <div className="flex grow-3 flex-col">
                    <span className="text-[13px] text-glass-muted">
                      {t(`${section}.event_name`)}
                    </span>
                    <input
                      type="text"
                      value={event.name}
                      placeholder={t(`${section}.event_name`)}
                      onChange={(change) => updateEvent(index, { name: change.target.value })}
                      className="h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 font-[inherit] text-[16px] text-glass-foreground outline-none transition duration-200 placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground"
                    />
                  </div>
                </div>
                <div className="flex flex-row items-center gap-[25px]">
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
                    icon={<MdCancel />}
                    label={t('modals.main.marketplace.product.buttons.remove')}
                  />
                </div>
              </div>
            ))}
          </div>
          {events.length === 0 && (
            <div className="grid h-[400px] place-items-center [&_button]:px-5">
              <div className={emptyNewMessage}>
                <MdEventNote />
                <span className={titleStyle}>{t(`${section}.no_events`)}</span>
                <span className={subtitleStyle}>{t(`${section}.no_events_description`)}</span>
                {addButton(t(`${section}.add_event`))}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  if (currentSubSection === 'appearance') {
    const weight = `${section}.appearance.font_weight`;
    const style = `${section}.appearance.font_style`;

    return (
      <>
        <Header
          title={t(`${section}.title`)}
          secondaryTitle={t(`${section}.appearance.title`)}
          report={false}
        >
          {resetButton(false)}
        </Header>
        <Row>
          <Content
            title={t(`${section}.appearance.font.title`)}
            subtitle={t(`${section}.appearance.font.description`)}
          />
          <Action>
            <Dropdown
              label={t(`${section}.appearance.font.custom`)}
              name="greetingFont"
              category="greeting"
              searchable
              items={googleFonts.map((font: string) => ({ value: font, text: font }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${weight}.title`)} subtitle={t(`${weight}.description`)} />
          <Action>
            <Dropdown
              label={t(`${weight}.title`)}
              name="greetingFontWeight"
              category="greeting"
              items={(
                [
                  ['700', 'bold'],
                  ['100', 'thin'],
                  ['200', 'extra_light'],
                  ['300', 'light'],
                  ['400', 'normal'],
                  ['500', 'medium'],
                  ['600', 'semi_bold'],
                  ['800', 'extra_bold'],
                ] as const
              ).map(([value, key]) => ({ value, text: t(`${weight}.${key}`) }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${style}.title`)} subtitle={t(`${style}.description`)} />
          <Action>
            <Dropdown
              label={t(`${style}.title`)}
              name="greetingFontStyle"
              category="greeting"
              items={(['normal', 'italic', 'oblique'] as const).map((value) => ({
                value,
                text: t(`${style}.${value}`),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t(`${section}.appearance.color.title`)}
            subtitle={t(`${section}.appearance.color.description`)}
          />
          <Action>
            <ColourPicker
              name="greetingColor"
              label={t(`${section}.appearance.color.title`)}
              category="greeting"
              defaultValue="#ffffff"
            />
          </Action>
        </Row>
      </>
    );
  }

  return (
    <>
      <Header
        title={t(`${section}.title`)}
        setting="greeting"
        category="greeting"
        element=".greeting"
        visibilityToggle
      />
      <WidgetPreview setting="greeting">
        <Greeting preview />
      </WidgetPreview>
      <PreferencesWrapper
        setting="greeting"
        zoomSetting="zoomGreeting"
        category="greeting"
        visibilityToggle
      >
        <Row final>
          <Content
            title={t('modals.main.settings.additional_settings')}
            subtitle={t(`${section}.additional`)}
          />
          <Action>
            <Checkbox
              name="defaultGreetingMessage"
              text={t(`${section}.default`)}
              category="greeting"
            />
            <Text title={t(`${section}.name`)} name="greetingName" category="greeting" />
          </Action>
        </Row>
        <Section
          title={t(`${section}.appearance.title`)}
          subtitle={t(`${section}.appearance.description`)}
          onClick={() => onSubSectionChange('appearance', sectionName)}
          icon={<MdPalette />}
        >
          {resetButton(true)}
        </Section>
        <Section
          title={t(`${section}.events`)}
          subtitle={t(`${section}.events_description`)}
          onClick={() => onSubSectionChange('events', sectionName)}
          icon={<MdEventNote />}
        />
      </PreferencesWrapper>
    </>
  );
}

export default GreetingOptions;

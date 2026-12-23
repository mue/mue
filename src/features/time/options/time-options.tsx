import type { ReactNode } from 'react';
import { MdPalette, MdRefresh } from 'react-icons/md';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Radio } from '@/components/settings/controls/radio';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import { WidgetPreview } from '@/components/settings/preview';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { Clock } from '@/features/time/clock';

const section = 'modals.main.settings.sections.time';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function TimeOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const timeType = useSetting('timeType');

  const resetAppearance = () => {
    localStorage.removeItem('clockFont');
    localStorage.removeItem('clockFontStyle');
    setRawSetting('clockFontWeight', '700');
    for (const key of ['clockColor', 'hourColour', 'minuteColour', 'secondColour']) {
      setRawSetting(key, '#ffffff');
    }
    EventBus.emit('refresh', 'clock');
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

  const colour = (name: string, label: string, final = false) => (
    <Row final={final}>
      <Content title={label} />
      <Action>
        <ColourPicker name={name} label={label} category="clock" defaultValue="#ffffff" />
      </Action>
    </Row>
  );

  const digital = (
    <Row final>
      <Content title={t(`${section}.digital.title`)} subtitle={t(`${section}.digital.subtitle`)} />
      <Action>
        <Radio
          name="timeformat"
          options={[
            { name: t(`${section}.digital.twentyfourhour`), value: 'twentyfourhour' },
            { name: t(`${section}.digital.twelvehour`), value: 'twelvehour' },
          ]}
          category="clock"
        />
        <Checkbox name="seconds" text={t(`${section}.digital.seconds`)} category="clock" />
        <Checkbox name="zero" text={t(`${section}.digital.zero`)} category="clock" />
      </Action>
    </Row>
  );

  const typeSettings: Record<string, ReactNode> = {
    digital,
    analogue: (
      <Row final>
        <Content
          title={t(`${section}.analogue.title`)}
          subtitle={t(`${section}.analogue.subtitle`)}
        />
        <Action>
          {(
            [
              ['secondHand', 'second_hand'],
              ['minuteHand', 'minute_hand'],
              ['hourHand', 'hour_hand'],
              ['hourMarks', 'hour_marks'],
              ['minuteMarks', 'minute_marks'],
              ['roundClock', 'round_clock'],
            ] as const
          ).map(([name, key]) => (
            <Checkbox
              key={name}
              name={name}
              text={t(`${section}.analogue.${key}`)}
              category="clock"
            />
          ))}
        </Action>
      </Row>
    ),
    verticalClock: (
      <>
        {colour('hourColour', t(`${section}.vertical_clock.change_hour_colour`))}
        {colour('minuteColour', t(`${section}.vertical_clock.change_minute_colour`))}
        {colour('secondColour', t(`${section}.vertical_clock.change_second_colour`))}
        {digital}
      </>
    ),
  };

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
              name="clockFont"
              category="clock"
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
              name="clockFontWeight"
              category="clock"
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
              name="clockFontStyle"
              category="clock"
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
              name="clockColor"
              label={t(`${section}.appearance.color.title`)}
              category="clock"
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
        setting="time"
        category="clock"
        element=".clock-container"
        visibilityToggle
      />
      <WidgetPreview setting="time">
        <Clock preview />
      </WidgetPreview>
      <PreferencesWrapper setting="time" zoomSetting="zoomClock" category="clock" visibilityToggle>
        <Section
          title={t(`${section}.appearance.title`)}
          subtitle={t(`${section}.appearance.description`)}
          onClick={() => onSubSectionChange('appearance', sectionName)}
          icon={<MdPalette />}
        >
          {resetButton(true)}
        </Section>
        <Row final={timeType === 'percentageComplete'}>
          <Content title={t(`${section}.type`)} subtitle={t(`${section}.type_subtitle`)} />
          <Action>
            <Dropdown
              name="timeType"
              category="clock"
              items={[
                { value: 'digital', text: t(`${section}.digital.title`) },
                { value: 'analogue', text: t(`${section}.analogue.title`) },
                { value: 'percentageComplete', text: t(`${section}.percentage_complete`) },
                { value: 'verticalClock', text: t(`${section}.vertical_clock.title`) },
              ]}
            />
          </Action>
        </Row>
        {typeSettings[timeType] ?? null}
      </PreferencesWrapper>
    </>
  );
}

export default TimeOptions;

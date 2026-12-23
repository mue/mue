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
import { useT } from '@/lib/i18n';
import { resetSetting, useSetting, type PathOf } from '@/lib/settings';
import { Clock } from '@/features/time/clock';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function TimeOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const timeType = useSetting('time.type');

  const resetAppearance = () => {
    resetSetting('time.font');
    resetSetting('time.colour');
    resetSetting('time.verticalColours');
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
      label={t('common.actions.reset')}
    />
  );

  const colour = (name: PathOf<string>, label: string, final = false) => (
    <Row final={final}>
      <Content title={label} />
      <Action>
        <ColourPicker name={name} label={label} defaultValue="#ffffff" />
      </Action>
    </Row>
  );

  const digital = (
    <Row final>
      <Content
        title={t('time.settings.digital.title')}
        subtitle={t('time.settings.digital.description')}
      />
      <Action>
        <Radio
          name="time.format"
          options={[
            {
              name: t('time.settings.digital.options.twenty_four_hour'),
              value: 'twentyfourhour',
            },
            {
              name: t('time.settings.digital.options.twelve_hour'),
              value: 'twelvehour',
            },
          ]}
        />
        <Checkbox name="time.seconds" text={t('time.settings.digital.seconds')} />
        <Checkbox name="time.zeroPadded" text={t('time.settings.digital.zero')} />
      </Action>
    </Row>
  );

  const typeSettings: Record<string, ReactNode> = {
    digital,
    analogue: (
      <Row final>
        <Content
          title={t('time.settings.analogue.title')}
          subtitle={t('time.settings.analogue.description')}
        />
        <Action>
          {(
            [
              ['time.analogue.secondHand', 'second_hand'],
              ['time.analogue.minuteHand', 'minute_hand'],
              ['time.analogue.hourHand', 'hour_hand'],
              ['time.analogue.hourMarks', 'hour_marks'],
              ['time.analogue.minuteMarks', 'minute_marks'],
              ['time.analogue.round', 'round_clock'],
            ] as const
          ).map(([name, key]) => (
            <Checkbox key={name} name={name} text={t(`time.settings.analogue.${key}`)} />
          ))}
        </Action>
      </Row>
    ),
    verticalClock: (
      <>
        {colour('time.verticalColours.hour', t('time.settings.vertical_clock.hour_colour'))}
        {colour('time.verticalColours.minute', t('time.settings.vertical_clock.minute_colour'))}
        {colour('time.verticalColours.second', t('time.settings.vertical_clock.second_colour'))}
        {digital}
      </>
    ),
  };

  if (currentSubSection === 'appearance') {
    return (
      <>
        <Header
          title={t('time.settings.title')}
          secondaryTitle={t('common.appearance.title')}
          report={false}
        >
          {resetButton(false)}
        </Header>
        <Row>
          <Content
            title={t('common.appearance.font.title')}
            subtitle={t('time.settings.appearance.font.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.custom')}
              name="time.font.family"
              searchable
              items={googleFonts.map((font: string) => ({ value: font, text: font }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('common.appearance.font.weight.title')}
            subtitle={t('time.settings.appearance.font.weight.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.weight.title')}
              name="time.font.weight"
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
              ).map(([value, key]) => ({
                value,
                text: t(`common.appearance.font.weight.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('common.appearance.font.style.title')}
            subtitle={t('time.settings.appearance.font.style.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.style.title')}
              name="time.font.style"
              items={(['normal', 'italic', 'oblique'] as const).map((value) => ({
                value,
                text: t(`common.appearance.font.style.${value}`),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('common.appearance.color.title')}
            subtitle={t('time.settings.appearance.color.description')}
          />
          <Action>
            <ColourPicker
              name="time.colour"
              label={t('common.appearance.color.title')}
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
        title={t('time.settings.title')}
        setting="time.enabled"
        element=".clock-container"
        visibilityToggle
      />
      <WidgetPreview setting="time.enabled">
        <Clock preview />
      </WidgetPreview>
      <PreferencesWrapper setting="time.enabled" zoomSetting="time.zoom" visibilityToggle>
        <Section
          title={t('common.appearance.title')}
          subtitle={t('time.settings.appearance.description')}
          onClick={() => onSubSectionChange('appearance', sectionName)}
          icon={<MdPalette />}
        >
          {resetButton(true)}
        </Section>
        <Row final={timeType === 'percentageComplete'}>
          <Content
            title={t('time.settings.type.title')}
            subtitle={t('time.settings.type.description')}
          />
          <Action>
            <Dropdown
              name="time.type"
              items={[
                { value: 'digital', text: t('time.settings.digital.title') },
                { value: 'analogue', text: t('time.settings.analogue.title') },
                {
                  value: 'percentageComplete',
                  text: t('time.settings.percentage_complete'),
                },
                {
                  value: 'verticalClock',
                  text: t('time.settings.vertical_clock.title'),
                },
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

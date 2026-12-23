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
import { removeRawSetting, setRawSetting, useSetting } from '@/lib/settings';
import { Clock } from '@/features/time/clock';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function TimeOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const timeType = useSetting('timeType');

  const resetAppearance = () => {
    removeRawSetting('clockFont');
    removeRawSetting('clockFontStyle');
    setRawSetting('clockFontWeight', '700');
    for (const key of ['clockColor', 'hourColour', 'minuteColour', 'secondColour']) {
      setRawSetting(key, '#ffffff');
    }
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
        <ColourPicker name={name} label={label} defaultValue="#ffffff" />
      </Action>
    </Row>
  );

  const digital = (
    <Row final>
      <Content
        title={t('modals.main.settings.sections.time.digital.title')}
        subtitle={t('modals.main.settings.sections.time.digital.subtitle')}
      />
      <Action>
        <Radio
          name="timeformat"
          options={[
            {
              name: t('modals.main.settings.sections.time.digital.twentyfourhour'),
              value: 'twentyfourhour',
            },
            {
              name: t('modals.main.settings.sections.time.digital.twelvehour'),
              value: 'twelvehour',
            },
          ]}
        />
        <Checkbox name="seconds" text={t('modals.main.settings.sections.time.digital.seconds')} />
        <Checkbox name="zero" text={t('modals.main.settings.sections.time.digital.zero')} />
      </Action>
    </Row>
  );

  const typeSettings: Record<string, ReactNode> = {
    digital,
    analogue: (
      <Row final>
        <Content
          title={t('modals.main.settings.sections.time.analogue.title')}
          subtitle={t('modals.main.settings.sections.time.analogue.subtitle')}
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
              text={t(`modals.main.settings.sections.time.analogue.${key}`)}
            />
          ))}
        </Action>
      </Row>
    ),
    verticalClock: (
      <>
        {colour(
          'hourColour',
          t('modals.main.settings.sections.time.vertical_clock.change_hour_colour'),
        )}
        {colour(
          'minuteColour',
          t('modals.main.settings.sections.time.vertical_clock.change_minute_colour'),
        )}
        {colour(
          'secondColour',
          t('modals.main.settings.sections.time.vertical_clock.change_second_colour'),
        )}
        {digital}
      </>
    ),
  };

  if (currentSubSection === 'appearance') {
    return (
      <>
        <Header
          title={t('modals.main.settings.sections.time.title')}
          secondaryTitle={t('modals.main.settings.sections.time.appearance.title')}
          report={false}
        >
          {resetButton(false)}
        </Header>
        <Row>
          <Content
            title={t('modals.main.settings.sections.time.appearance.font.title')}
            subtitle={t('modals.main.settings.sections.time.appearance.font.description')}
          />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.time.appearance.font.custom')}
              name="clockFont"
              searchable
              items={googleFonts.map((font: string) => ({ value: font, text: font }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('modals.main.settings.sections.time.appearance.font_weight.title')}
            subtitle={t('modals.main.settings.sections.time.appearance.font_weight.description')}
          />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.time.appearance.font_weight.title')}
              name="clockFontWeight"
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
                text: t(`modals.main.settings.sections.time.appearance.font_weight.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('modals.main.settings.sections.time.appearance.font_style.title')}
            subtitle={t('modals.main.settings.sections.time.appearance.font_style.description')}
          />
          <Action>
            <Dropdown
              label={t('modals.main.settings.sections.time.appearance.font_style.title')}
              name="clockFontStyle"
              items={(['normal', 'italic', 'oblique'] as const).map((value) => ({
                value,
                text: t(`modals.main.settings.sections.time.appearance.font_style.${value}`),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('modals.main.settings.sections.time.appearance.color.title')}
            subtitle={t('modals.main.settings.sections.time.appearance.color.description')}
          />
          <Action>
            <ColourPicker
              name="clockColor"
              label={t('modals.main.settings.sections.time.appearance.color.title')}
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
        title={t('modals.main.settings.sections.time.title')}
        setting="time"
        element=".clock-container"
        visibilityToggle
      />
      <WidgetPreview setting="time">
        <Clock preview />
      </WidgetPreview>
      <PreferencesWrapper setting="time" zoomSetting="zoomClock" visibilityToggle>
        <Section
          title={t('modals.main.settings.sections.time.appearance.title')}
          subtitle={t('modals.main.settings.sections.time.appearance.description')}
          onClick={() => onSubSectionChange('appearance', sectionName)}
          icon={<MdPalette />}
        >
          {resetButton(true)}
        </Section>
        <Row final={timeType === 'percentageComplete'}>
          <Content
            title={t('modals.main.settings.sections.time.type')}
            subtitle={t('modals.main.settings.sections.time.type_subtitle')}
          />
          <Action>
            <Dropdown
              name="timeType"
              items={[
                { value: 'digital', text: t('modals.main.settings.sections.time.digital.title') },
                { value: 'analogue', text: t('modals.main.settings.sections.time.analogue.title') },
                {
                  value: 'percentageComplete',
                  text: t('modals.main.settings.sections.time.percentage_complete'),
                },
                {
                  value: 'verticalClock',
                  text: t('modals.main.settings.sections.time.vertical_clock.title'),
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

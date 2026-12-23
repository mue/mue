import type { ReactNode } from 'react';

import { Checkbox } from '@/components/settings/controls/checkbox';
import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Radio } from '@/components/settings/controls/radio';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { AppearanceSection, WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, type PathOf } from '@/lib/settings';

import type { SectionProps } from '@/features/settings/settings';
import { Clock } from '@/features/time/clock';
import timezones from '@/features/time/timezones.json';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function TimeOptions({ currentSubSection, onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const timeType = useSetting('time.type');

  const colour = (name: PathOf<string>, label: string, final = false) => {
    return (
      <Row final={final}>
        <Content title={label} />

        <Action>
          <ColourPicker name={name} label={label} defaultValue="#ffffff" />
        </Action>
      </Row>
    );
  };

  const digital = (
    <Row>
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
      <Row>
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
    return <WidgetAppearance widget="time" />;
  }

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="time.enabled">
        <Clock preview />
      </WidgetPreview>

      <PreferencesWrapper setting="time.enabled" zoomSetting="time.zoom" visibilityToggle>
        <AppearanceSection
          widget="time"
          onOpen={() => onSubSectionChange('appearance', sectionName)}
        />

        <Row>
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

        <Row final>
          <Content
            title={t('settings.advanced.timezone.title')}
            subtitle={t('time.settings.timezone.description')}
          />

          <Action>
            <Dropdown
              name="time.timezone"
              searchable
              items={[
                { value: 'auto', text: t('time.settings.timezone.same') },
                ...timezones.map((zone) => ({ value: zone, text: zone })),
              ]}
            />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

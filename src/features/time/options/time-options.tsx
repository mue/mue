import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { Clock } from '@/features/time/clock';
import { CityOptions } from '@/features/time/options/city-options';
import timezones from '@/features/time/timezones.json';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const analogue = [
  ['time.analogue.secondHand', 'second_hand'],
  ['time.analogue.minuteHand', 'minute_hand'],
  ['time.analogue.hourHand', 'hour_hand'],
  ['time.analogue.hourMarks', 'hour_marks'],
  ['time.analogue.minuteMarks', 'minute_marks'],
  ['time.analogue.round', 'round_clock'],
] as const;

const verticalColours = [
  ['time.verticalColours.hour', 'hour_colour'],
  ['time.verticalColours.minute', 'minute_colour'],
  ['time.verticalColours.second', 'second_colour'],
] as const;

export function TimeOptions() {
  const t = useT();
  const timeType = useSetting('time.type');

  const type = t('time.settings.type.title');
  const timezone = t('settings.advanced.timezone.title');
  const world = timeType === 'world';
  const nameTitle = t('embed.settings.name');
  const layoutTitle = t('time.settings.world.layout.title');
  const vertical = timeType === 'verticalClock';
  const digital = t('time.settings.digital.title');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="time.enabled">
        <Clock preview />
      </WidgetPreview>

      <PreferencesWrapper setting="time.enabled">
        <Group>
          <Row title={type}>
            <Dropdown
              label={type}
              name="time.type"
              items={[
                { value: 'digital', text: digital },
                { value: 'analogue', text: t('time.settings.analogue.title') },
                { value: 'percentageComplete', text: t('time.settings.percentage_complete') },
                { value: 'verticalClock', text: t('time.settings.vertical_clock.title') },
                { value: 'world', text: t('time.settings.world.title') },
              ]}
            />
          </Row>

          {!world && (
            <Row title={timezone} description={t('time.settings.timezone.description')}>
              <Dropdown
                label={timezone}
                name="time.timezone"
                searchable
                items={[
                  { value: 'auto', text: t('time.settings.timezone.same') },
                  ...timezones.map((zone) => ({ value: zone, text: zone })),
                ]}
              />
            </Row>
          )}

          {world && (
            <Row title={layoutTitle}>
              <Segmented
                name="time.worldLayout"
                label={layoutTitle}
                options={[
                  { value: 'list', label: t('time.settings.world.layout.options.list') },
                  { value: 'row', label: t('time.settings.world.layout.options.row') },
                ]}
              />
            </Row>
          )}

          <Row
            title={nameTitle}
            description={world ? undefined : t('time.settings.name_description')}
          >
            <Text
              label={nameTitle}
              name="time.name"
              placeholder={world ? t('time.settings.world.title') : undefined}
            />
          </Row>

          <ZoomRow name="time.zoom" />
        </Group>

        {world && <CityOptions />}

        {(timeType === 'digital' || vertical || world) && (
          <Group title={digital}>
            <Row title={t('time.settings.digital.format')}>
              <Segmented
                name="time.format"
                label={t('time.settings.digital.format')}
                options={[
                  {
                    value: 'twentyfourhour',
                    label: t('time.settings.digital.options.twenty_four_hour'),
                  },
                  {
                    value: 'twelvehour',
                    label: t('time.settings.digital.options.twelve_hour'),
                  },
                ]}
              />
            </Row>

            <SwitchRow name="time.seconds" title={t('time.settings.digital.seconds')} />
            <SwitchRow name="time.zeroPadded" title={t('time.settings.digital.zero')} />
          </Group>
        )}

        {timeType === 'analogue' && (
          <Group title={t('time.settings.analogue.title')}>
            {analogue.map(([name, key]) => (
              <SwitchRow key={name} name={name} title={t(`time.settings.analogue.${key}`)} />
            ))}
          </Group>
        )}

        {vertical && (
          <Group title={t('time.settings.vertical_clock.title')}>
            {verticalColours.map(([name, key]) => {
              const title = t(`time.settings.vertical_clock.${key}`);

              return (
                <Row key={name} title={title} reset={name}>
                  <ColourPicker name={name} label={title} />
                </Row>
              );
            })}
          </Group>
        )}

        <WidgetAppearance widget="time" />
      </PreferencesWrapper>
    </>
  );
}

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { SectionProps } from '@/features/settings/settings';
import { Clock } from '@/features/time/clock';
import { CityOptions } from '@/features/time/options/city-options';
import timezones from '@/features/time/timezones.json';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const verticalColours = [
  ['time.verticalColours.hour', 'hour_colour'],
  ['time.verticalColours.minute', 'minute_colour'],
  ['time.verticalColours.second', 'second_colour'],
] as const;

function TypeRow() {
  const t = useT();
  const type = t('time.settings.type.title');
  const digital = t('time.settings.digital.title');

  return (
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
  );
}

function FormatRow() {
  const t = useT();

  return (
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
  );
}

export function TimeQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const type = useSetting('time.type');
  const cities = useSetting('time.cities');

  return (
    <>
      <TypeRow />

      {type === 'world' && (
        <PageRow
          title={t('time.settings.world.cities')}
          value={cities.length}
          onClick={() => onSubSectionChange('cities', sectionName)}
        />
      )}

      {['digital', 'verticalClock', 'world'].includes(type) && <FormatRow />}

      {type === 'digital' && (
        <SwitchRow name="time.seconds" title={t('time.settings.digital.seconds')} />
      )}

      {type === 'analogue' && (
        <SwitchRow name="time.secondHand" title={t('time.settings.analogue.second_hand')} />
      )}
    </>
  );
}

export function TimeOptions({ currentSubSection }: SectionProps) {
  const t = useT();
  const timeType = useSetting('time.type');

  const timezone = t('settings.advanced.timezone.title');
  const world = timeType === 'world';
  const nameTitle = t('embed.settings.name');
  const layoutTitle = t('time.settings.world.layout.title');
  const marksTitle = t('time.settings.analogue.marks.title');
  const numbersTitle = t('time.settings.analogue.numbers.title');
  const handsTitle = t('time.settings.analogue.hands.title');
  const vertical = timeType === 'verticalClock';
  const digital = t('time.settings.digital.title');

  if (currentSubSection === 'cities') {
    return (
      <>
        <Header title={t('time.settings.world.cities')} />
        <CityOptions titled={false} />
      </>
    );
  }

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="time.enabled">
        <Clock preview />
      </WidgetPreview>

      <PreferencesWrapper setting="time.enabled">
        <Group>
          <TypeRow />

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
            <FormatRow />

            <SwitchRow name="time.seconds" title={t('time.settings.digital.seconds')} />
            <SwitchRow name="time.zeroPadded" title={t('time.settings.digital.zero')} />
          </Group>
        )}

        {timeType === 'analogue' && (
          <Group title={t('time.settings.analogue.title')}>
            <SwitchRow name="time.secondHand" title={t('time.settings.analogue.second_hand')} />

            <Row title={marksTitle}>
              <Segmented
                name="time.marks"
                label={marksTitle}
                options={(['none', 'hours', 'all'] as const).map((value) => ({
                  value,
                  label: t(`time.settings.analogue.marks.options.${value}`),
                }))}
              />
            </Row>

            <Row title={numbersTitle}>
              <Segmented
                name="time.numbers"
                label={numbersTitle}
                options={(['none', 'numbers', 'roman'] as const).map((value) => ({
                  value,
                  label: t(`time.settings.analogue.numbers.options.${value}`),
                }))}
              />
            </Row>

            <Row title={handsTitle}>
              <Segmented
                name="time.hands"
                label={handsTitle}
                options={(['classic', 'thin', 'bold'] as const).map((value) => ({
                  value,
                  label: t(`time.settings.analogue.hands.options.${value}`),
                }))}
              />
            </Row>

            <SwitchRow name="time.round" title={t('time.settings.analogue.round_clock')} />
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

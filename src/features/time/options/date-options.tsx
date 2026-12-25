import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { DateWidget } from '@/features/time/date';
import { dateText } from '@/features/time/format';
import type { WeekStart } from '@/features/time/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const FORMATS = ['DMY', 'MDY', 'YMD'];
const NO_WEEK = 'none';
const TODAY = new Date();

function TypeRow() {
  const t = useT();
  const type = t('date.settings.type.title');

  return (
    <Row title={type}>
      <Segmented
        name="date.type"
        label={type}
        options={[
          { value: 'long', label: t('date.settings.type.options.long') },
          { value: 'short', label: t('date.settings.type.options.short') },
          { value: 'custom', label: t('date.settings.type.options.custom') },
        ]}
      />
    </Row>
  );
}

const PARTS =
  '{weekday} {weekday_short} {day} {day_padded} {month} {month_short} {month_number} {year} {week}';

const SUNDAY = new Date(2023, 0, 1);

function WeekRow() {
  const t = useT();
  const language = useLanguage();
  const { setSetting } = useSettingActions();
  const shown = useSetting('date.weekNumber');
  const start = useSetting('date.weekStart');

  const title = t('date.settings.week_number');

  const startingOn = (offset: number) => {
    const date = new Date(SUNDAY);

    date.setDate(date.getDate() + offset);

    const day = date.toLocaleDateString(language, { weekday: 'long' });

    return t('date.settings.week_options.starting', { day });
  };

  const choose = (next: string) => {
    setSetting('date.weekNumber', next !== NO_WEEK);

    if (next !== NO_WEEK) {
      setSetting('date.weekStart', next as WeekStart);
    }
  };

  return (
    <Row title={title}>
      <Dropdown
        label={title}
        value={shown ? start : NO_WEEK}
        onChange={choose}
        items={[
          { value: NO_WEEK, text: t('date.settings.week_options.none') },
          { value: 'monday', text: startingOn(1) },
          { value: 'sunday', text: startingOn(0) },
          { value: 'saturday', text: startingOn(6) },
        ]}
      />
    </Row>
  );
}

function FormatRow() {
  const t = useT();
  const language = useLanguage();

  const settings = {
    dateType: useSetting('date.type'),
    datezero: useSetting('date.zeroPadded'),
    shortFormat: useSetting('date.shortSeparator'),
    datenth: useSetting('date.ordinal'),
    dayofweek: useSetting('date.dayOfWeek'),
  };

  const title = t('date.settings.format');

  return (
    <Row title={title}>
      <Dropdown
        label={title}
        name="date.format"
        items={FORMATS.map((value) => ({
          value,
          text: dateText(TODAY, { ...settings, dateFormat: value }, language) ?? value,
        }))}
      />
    </Row>
  );
}

function PatternRow() {
  const t = useT();
  const title = t('date.settings.pattern.title');

  return (
    <Row
      title={title}
      description={t('date.settings.pattern.description', { parts: PARTS })}
      reset="date.pattern"
    >
      <Text label={title} name="date.pattern" />
    </Row>
  );
}

export function DateQuick() {
  const t = useT();
  const type = useSetting('date.type');
  const long = type === 'long';
  const custom = type === 'custom';

  return (
    <>
      <TypeRow />
      {custom ? <PatternRow /> : <FormatRow />}

      {long && <SwitchRow name="date.dayOfWeek" title={t('date.settings.day_of_week')} />}
    </>
  );
}

export function DateOptions() {
  const t = useT();
  const type = useSetting('date.type');
  const long = type === 'long';
  const custom = type === 'custom';

  const separator = t('date.settings.short_separator.title');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="date.enabled">
        <DateWidget preview />
      </WidgetPreview>

      <PreferencesWrapper setting="date.enabled">
        <Group>
          <TypeRow />

          <ZoomRow name="date.zoom" />
        </Group>

        <Group title={t('background.settings.display.title')}>
          {custom ? <PatternRow /> : <FormatRow />}

          {long && (
            <>
              <SwitchRow name="date.dayOfWeek" title={t('date.settings.day_of_week')} />
              <SwitchRow name="date.ordinal" title={t('date.settings.ordinal')} />
            </>
          )}

          {type === 'short' && (
            <>
              <Row title={separator}>
                <Dropdown
                  label={separator}
                  name="date.shortSeparator"
                  items={(['dash', 'dots', 'gaps', 'slashes'] as const).map((value) => ({
                    value,
                    text: t(`date.settings.short_separator.options.${value}`),
                  }))}
                />
              </Row>

              <SwitchRow name="date.zeroPadded" title={t('time.settings.digital.zero')} />
            </>
          )}

          <WeekRow />
        </Group>

        <WidgetAppearance widget="date" />
      </PreferencesWrapper>
    </>
  );
}

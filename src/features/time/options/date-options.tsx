import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { DateWidget } from '@/features/time/date';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const formats = ['DMY', 'MDY', 'YMD'].map((format) => ({ value: format, text: format }));

function TypeRow() {
  const t = useT();
  const type = t('time.settings.type.title');

  return (
    <Row
      title={type}
      description={
        <span className="in-data-compact:hidden">{t('date.settings.type.description')}</span>
      }
    >
      <Segmented
        name="date.type"
        label={type}
        options={[
          { value: 'long', label: t('date.settings.type.options.long') },
          { value: 'short', label: t('date.settings.type.options.short') },
        ]}
      />
    </Row>
  );
}

const SUNDAY = new Date(2023, 0, 1);

function WeekStartRow() {
  const t = useT();
  const language = useLanguage();
  const title = t('date.settings.week_start.title');

  const dayName = (offset: number) => {
    const day = new Date(SUNDAY);

    day.setDate(day.getDate() + offset);

    return day.toLocaleDateString(language, { weekday: 'long' });
  };

  return (
    <Row title={title} description={t('date.settings.week_start.description')}>
      <Dropdown
        label={title}
        name="date.weekStart"
        items={[
          { value: 'monday', text: dayName(1) },
          { value: 'sunday', text: dayName(0) },
          { value: 'saturday', text: dayName(6) },
        ]}
      />
    </Row>
  );
}

function FormatRow() {
  const t = useT();
  const long = useSetting('date.type') === 'long';
  const title = long ? t('date.settings.long_format') : t('date.settings.short_format');

  return (
    <Row title={title}>
      <Dropdown
        key={title}
        label={title}
        name={long ? 'date.longFormat' : 'date.shortFormat'}
        items={formats}
      />
    </Row>
  );
}

export function DateQuick() {
  const t = useT();
  const long = useSetting('date.type') === 'long';

  return (
    <>
      <TypeRow />
      <FormatRow />

      {long && <SwitchRow name="date.dayOfWeek" title={t('date.settings.day_of_week')} />}
    </>
  );
}

export function DateOptions() {
  const t = useT();
  const long = useSetting('date.type') === 'long';
  const week = useSetting('date.weekNumber');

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
          {long ? (
            <>
              <FormatRow />

              <SwitchRow name="date.dayOfWeek" title={t('date.settings.day_of_week')} />
              <SwitchRow name="date.ordinal" title={t('date.settings.ordinal')} />
            </>
          ) : (
            <>
              <FormatRow />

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
            </>
          )}

          <SwitchRow name="date.weekNumber" title={t('date.settings.week_number')} />
          {week && <WeekStartRow />}
          <SwitchRow name="date.zeroPadded" title={t('time.settings.digital.zero')} />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

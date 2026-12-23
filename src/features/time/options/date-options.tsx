import { Dropdown } from '@/components/settings/controls/dropdown';
import { Segmented } from '@/components/settings/controls/segmented';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { DateWidget } from '@/features/time/date';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const formats = ['DMY', 'MDY', 'YMD'].map((format) => ({ value: format, text: format }));

export function DateOptions() {
  const t = useT();
  const long = useSetting('date.type') === 'long';

  const type = t('time.settings.type.title');
  const longFormat = t('date.settings.long_format');
  const shortFormat = t('date.settings.short_format');
  const separator = t('date.settings.short_separator.title');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="date.enabled">
        <DateWidget preview />
      </WidgetPreview>

      <PreferencesWrapper setting="date.enabled">
        <Group>
          <Row title={type} description={t('date.settings.type.description')}>
            <Segmented
              name="date.type"
              label={type}
              options={[
                { value: 'long', label: t('date.settings.type.options.long') },
                { value: 'short', label: t('date.settings.type.options.short') },
              ]}
            />
          </Row>

          <ZoomRow name="date.zoom" />
        </Group>

        <Group title={t('background.settings.display.title')}>
          {long ? (
            <>
              <Row title={longFormat}>
                <Dropdown label={longFormat} name="date.longFormat" items={formats} />
              </Row>

              <SwitchRow name="date.dayOfWeek" title={t('date.settings.day_of_week')} />
              <SwitchRow name="date.ordinal" title={t('date.settings.ordinal')} />
            </>
          ) : (
            <>
              <Row title={shortFormat}>
                <Dropdown label={shortFormat} name="date.shortFormat" items={formats} />
              </Row>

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
          <SwitchRow name="date.zeroPadded" title={t('time.settings.digital.zero')} />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

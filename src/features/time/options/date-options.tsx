import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { DateWidget } from '@/features/time/date';

const formats = ['DMY', 'MDY', 'YMD'].map((format) => ({ value: format, text: format }));

export function DateOptions() {
  const t = useT();
  const long = useSetting('date.type') === 'long';

  return (
    <>
      <Header
        title={t('date.settings.title')}
        setting="date.enabled"
        element=".date"
        visibilityToggle
      />
      <WidgetPreview setting="date.enabled">
        <DateWidget preview />
      </WidgetPreview>
      <PreferencesWrapper setting="date.enabled" zoomSetting="date.zoom" visibilityToggle>
        <Row>
          <Content
            title={t('time.settings.type.title')}
            subtitle={t('date.settings.type.description')}
          />
          <Action>
            <Dropdown
              name="date.type"
              items={[
                { value: 'long', text: t('date.settings.type.options.long') },
                { value: 'short', text: t('date.settings.type.options.short') },
              ]}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={
              long ? t('date.settings.type.options.long') : t('date.settings.type.options.short')
            }
            subtitle={t('date.settings.display.description')}
          />
          <Action>
            {long ? (
              <>
                <Dropdown
                  label={t('date.settings.long_format')}
                  name="date.longFormat"
                  items={formats}
                />
                <Checkbox name="date.dayOfWeek" text={t('date.settings.day_of_week')} />
                <Checkbox name="date.ordinal" text={t('date.settings.ordinal')} />
              </>
            ) : (
              <>
                <Dropdown
                  label={t('date.settings.short_format')}
                  name="date.shortFormat"
                  items={formats}
                />
                <Dropdown
                  label={t('date.settings.short_separator.title')}
                  name="date.shortSeparator"
                  items={(['dash', 'dots', 'gaps', 'slashes'] as const).map((value) => ({
                    value,
                    text: t(`date.settings.short_separator.options.${value}`),
                  }))}
                />
              </>
            )}
            <Checkbox name="date.weekNumber" text={t('date.settings.week_number')} />
            <Checkbox name="date.zeroPadded" text={t('time.settings.digital.zero')} />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default DateOptions;

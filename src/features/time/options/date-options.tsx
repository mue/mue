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
  const long = useSetting('dateType') === 'long';

  return (
    <>
      <Header title={t('date.settings.title')} setting="date" element=".date" visibilityToggle />
      <WidgetPreview setting="date">
        <DateWidget preview />
      </WidgetPreview>
      <PreferencesWrapper setting="date" zoomSetting="zoomDate" visibilityToggle>
        <Row>
          <Content
            title={t('time.settings.type.title')}
            subtitle={t('date.settings.type.description')}
          />
          <Action>
            <Dropdown
              name="dateType"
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
                  name="longFormat"
                  items={formats}
                />
                <Checkbox name="dayofweek" text={t('date.settings.day_of_week')} />
                <Checkbox name="datenth" text={t('date.settings.ordinal')} />
              </>
            ) : (
              <>
                <Dropdown
                  label={t('date.settings.short_format')}
                  name="dateFormat"
                  items={formats}
                />
                <Dropdown
                  label={t('date.settings.short_separator.title')}
                  name="shortFormat"
                  items={(['dash', 'dots', 'gaps', 'slashes'] as const).map((value) => ({
                    value,
                    text: t(`date.settings.short_separator.options.${value}`),
                  }))}
                />
              </>
            )}
            <Checkbox name="weeknumber" text={t('date.settings.week_number')} />
            <Checkbox name="datezero" text={t('time.settings.digital.zero')} />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default DateOptions;

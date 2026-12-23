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
      <Header
        title={t('modals.main.settings.sections.date.title')}
        setting="date"
        element=".date"
        visibilityToggle
      />
      <WidgetPreview setting="date">
        <DateWidget preview />
      </WidgetPreview>
      <PreferencesWrapper setting="date" zoomSetting="zoomDate" visibilityToggle>
        <Row>
          <Content
            title={t('modals.main.settings.sections.time.type')}
            subtitle={t('modals.main.settings.sections.date.type.subtitle')}
          />
          <Action>
            <Dropdown
              name="dateType"
              items={[
                { value: 'long', text: t('modals.main.settings.sections.date.type.long') },
                { value: 'short', text: t('modals.main.settings.sections.date.type.short') },
              ]}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={
              long
                ? t('modals.main.settings.sections.date.type.long')
                : t('modals.main.settings.sections.date.type.short')
            }
            subtitle={t('modals.main.settings.sections.date.type_settings')}
          />
          <Action>
            {long ? (
              <>
                <Dropdown
                  label={t('modals.main.settings.sections.date.long_format')}
                  name="longFormat"
                  items={formats}
                />
                <Checkbox
                  name="dayofweek"
                  text={t('modals.main.settings.sections.date.day_of_week')}
                />
                <Checkbox name="datenth" text={t('modals.main.settings.sections.date.datenth')} />
              </>
            ) : (
              <>
                <Dropdown
                  label={t('modals.main.settings.sections.date.short_format')}
                  name="dateFormat"
                  items={formats}
                />
                <Dropdown
                  label={t('modals.main.settings.sections.date.short_separator.title')}
                  name="shortFormat"
                  items={(['dash', 'dots', 'gaps', 'slashes'] as const).map((value) => ({
                    value,
                    text: t(`modals.main.settings.sections.date.short_separator.${value}`),
                  }))}
                />
              </>
            )}
            <Checkbox
              name="weeknumber"
              text={t('modals.main.settings.sections.date.week_number')}
            />
            <Checkbox name="datezero" text={t('modals.main.settings.sections.time.digital.zero')} />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default DateOptions;

import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { DateWidget } from '@/features/time/date';

const section = 'modals.main.settings.sections.date';
const formats = ['DMY', 'MDY', 'YMD'].map((format) => ({ value: format, text: format }));

export function DateOptions() {
  const t = useT();
  const long = useSetting('dateType') === 'long';

  return (
    <>
      <Header title={t(`${section}.title`)} setting="date" element=".date" visibilityToggle />
      <WidgetPreview setting="date">
        <DateWidget preview />
      </WidgetPreview>
      <PreferencesWrapper setting="date" zoomSetting="zoomDate" visibilityToggle>
        <Row>
          <Content
            title={t('modals.main.settings.sections.time.type')}
            subtitle={t(`${section}.type.subtitle`)}
          />
          <Action>
            <Dropdown
              name="dateType"
              items={[
                { value: 'long', text: t(`${section}.type.long`) },
                { value: 'short', text: t(`${section}.type.short`) },
              ]}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={long ? t(`${section}.type.long`) : t(`${section}.type.short`)}
            subtitle={t(`${section}.type_settings`)}
          />
          <Action>
            {long ? (
              <>
                <Dropdown label={t(`${section}.long_format`)} name="longFormat" items={formats} />
                <Checkbox name="dayofweek" text={t(`${section}.day_of_week`)} />
                <Checkbox name="datenth" text={t(`${section}.datenth`)} />
              </>
            ) : (
              <>
                <Dropdown label={t(`${section}.short_format`)} name="dateFormat" items={formats} />
                <Dropdown
                  label={t(`${section}.short_separator.title`)}
                  name="shortFormat"
                  items={(['dash', 'dots', 'gaps', 'slashes'] as const).map((value) => ({
                    value,
                    text: t(`${section}.short_separator.${value}`),
                  }))}
                />
              </>
            )}
            <Checkbox name="weeknumber" text={t(`${section}.week_number`)} />
            <Checkbox name="datezero" text={t('modals.main.settings.sections.time.digital.zero')} />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default DateOptions;

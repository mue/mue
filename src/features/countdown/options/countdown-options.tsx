import { cn } from 'cn';
import { useState } from 'react';

import { field } from '@/components/classes';
import { DatePicker } from '@/components/settings/controls/date-picker';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { Countdown } from '@/features/countdown/countdown';
import { formatDate, parseDate } from '@/features/countdown/remaining';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function NameAndDate() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const date = useSetting('countdown.date');
  const name = t('embed.settings.name');

  const [newYear] = useState(() => new Date(new Date().getFullYear() + 1, 0, 1));

  return (
    <>
      <Row title={name}>
        <Text
          label={name}
          name="countdown.name"
          placeholder={t('countdown.settings.name_example')}
        />
      </Row>

      <Row title={t('countdown.settings.date.title')} reset="countdown.date">
        <DatePicker
          label={t('countdown.settings.date.title')}
          value={parseDate(date) ?? newYear}
          onChange={(next) => setSetting('countdown.date', formatDate(next))}
        />
      </Row>
    </>
  );
}

function StyleRow() {
  const t = useT();
  const styleTitle = t('countdown.settings.style.title');

  return (
    <Row title={styleTitle}>
      <Segmented
        name="countdown.style"
        label={styleTitle}
        options={[
          { value: 'card', label: t('countdown.settings.style.options.card') },
          { value: 'plain', label: t('countdown.settings.style.options.plain') },
        ]}
      />
    </Row>
  );
}

export function CountdownQuick() {
  return (
    <>
      <NameAndDate />
      <StyleRow />
    </>
  );
}

export function CountdownOptions() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const date = useSetting('countdown.date');
  const time = useSetting('countdown.time');
  const yearly = useSetting('countdown.yearly');
  const style = useSetting('countdown.style');

  const timeTitle = t('countdown.settings.time.title');
  const afterTitle = t('countdown.settings.after.title');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="countdown.enabled">
        <Countdown preview />
      </WidgetPreview>

      <PreferencesWrapper setting="countdown.enabled">
        <Group>
          <NameAndDate />

          <Row title={timeTitle} reset="countdown.time">
            <input
              type="time"
              value={time}
              aria-label={timeTitle}
              onChange={(event) => setSetting('countdown.time', event.target.value)}
              className={cn(field, 'w-[130px]')}
            />
          </Row>

          <SwitchRow name="countdown.yearly" title={t('countdown.settings.yearly.title')} />

          {!yearly && date && (
            <Row title={afterTitle}>
              <Segmented
                name="countdown.after"
                label={afterTitle}
                options={[
                  { value: 'count', label: t('countdown.settings.after.options.count') },
                  { value: 'hide', label: t('countdown.settings.after.options.hide') },
                ]}
              />
            </Row>
          )}
        </Group>

        <Group title={t('common.appearance.title')}>
          <StyleRow />

          {style === 'card' && (
            <SwitchRow name="countdown.seconds" title={t('time.settings.digital.seconds')} />
          )}

          <ZoomRow name="countdown.zoom" />
        </Group>

        <WidgetAppearance widget="countdown" />
      </PreferencesWrapper>
    </>
  );
}

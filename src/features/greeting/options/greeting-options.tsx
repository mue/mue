import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { Greeting } from '@/features/greeting/greeting';
import { SpecialDays } from '@/features/greeting/options/special-days';
import type { SectionProps } from '@/features/settings/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function NameRow() {
  const t = useT();
  const name = t('greeting.settings.name');

  return (
    <Row title={name} reset="greeting.name">
      <Text label={name} name="greeting.name" />
    </Row>
  );
}

export function GreetingQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();

  return (
    <>
      <NameRow />

      <Row
        title={t('greeting.settings.events.page')}
        onClick={() => onSubSectionChange('events', sectionName)}
      />
    </>
  );
}

export function GreetingOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const defaultMessage = useSetting('greeting.defaultMessage');

  if (currentSubSection === 'events') {
    return <SpecialDays />;
  }

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="greeting.enabled">
        <Greeting preview />
      </WidgetPreview>

      <PreferencesWrapper setting="greeting.enabled">
        <Group>
          <NameRow />

          <SwitchRow
            name="greeting.defaultMessage"
            title={t('greeting.settings.default_message')}
          />

          <Row
            title={t('greeting.settings.events.page')}
            onClick={() => onSubSectionChange('events', sectionName)}
          />

          <ZoomRow name="greeting.zoom" />
        </Group>

        <Group title={t('greeting.settings.messages.title')} inactive={!defaultMessage}>
          {(['morning', 'afternoon', 'evening', 'night'] as const).map((time) => {
            const title = t(`greeting.settings.messages.${time}`);

            return (
              <Row key={time} title={title} reset={`greeting.messages.${time}`}>
                <Text
                  label={title}
                  name={`greeting.messages.${time}`}
                  placeholder={t(`greeting.widget.${time === 'night' ? 'evening' : time}`)}
                />
              </Row>
            );
          })}
        </Group>

        <WidgetAppearance widget="greeting" />
      </PreferencesWrapper>
    </>
  );
}

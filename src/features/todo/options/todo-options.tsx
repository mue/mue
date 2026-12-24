import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';

import { ShowRow } from '@/features/widgets/options/show-row';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function TodoQuick() {
  const t = useT();
  const name = t('embed.settings.name');

  return (
    <>
      <Row title={name}>
        <Text label={name} name="todo.name" placeholder={t('todo.settings.title')} />
      </Row>

      <ShowRow type="todo" />
    </>
  );
}

export function TodoOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="todo.enabled">
        <Group>
          <TodoQuick />
          <SwitchRow name="todo.hideCompleted" title={t('todo.settings.hide_completed')} />

          <ZoomRow name="todo.zoom" />
        </Group>

        <WidgetAppearance widget="todo" />
      </PreferencesWrapper>
    </>
  );
}

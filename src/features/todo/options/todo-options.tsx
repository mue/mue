import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function TodoOptions() {
  const t = useT();
  const name = t('embed.settings.name');

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="todo.enabled">
        <Group>
          <Row title={name}>
            <Text label={name} name="todo.name" placeholder={t('todo.settings.title')} />
          </Row>

          <ZoomRow name="todo.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

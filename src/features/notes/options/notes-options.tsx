import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { ShowRow } from '@/features/widgets/options/show-row';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function NotesQuick() {
  const t = useT();
  const name = t('embed.settings.name');

  return (
    <>
      <Row title={name}>
        <Text label={name} name="notes.name" placeholder={t('notes.settings.title')} />
      </Row>

      <ShowRow type="notes" />
    </>
  );
}

export function NotesOptions() {
  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="notes.enabled">
        <Group>
          <NotesQuick />

          <ZoomRow name="notes.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

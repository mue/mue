import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function MaximiseQuick() {
  const t = useT();

  return <SwitchRow name="maximise.hover" title={t('widgets.settings.hover')} />;
}

export function MaximiseOptions() {
  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="maximise.enabled">
        <Group>
          <MaximiseQuick />
          <ZoomRow name="maximise.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

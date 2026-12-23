import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function SettingsButtonOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="settingsButton.enabled">
        <Group>
          <SwitchRow name="settingsButton.hover" title={t('widgets.settings.hover')} />
          <ZoomRow name="settingsButton.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

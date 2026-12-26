import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function PhotoArrowsQuick() {
  const t = useT();

  return <SwitchRow name="photoArrows.hover" title={t('widgets.settings.hover')} />;
}

export function PhotoArrowsOptions() {
  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="photoArrows.enabled">
        <Group>
          <PhotoArrowsQuick />
          <ZoomRow name="photoArrows.zoom" />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

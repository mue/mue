import { InfoIcon } from 'lucide-react';

import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { Search } from '@/features/search/search';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const voiceSearchSupported = () => {
  return navigator.userAgent.includes('Chrome') && !('InstallTrigger' in window);
};

export function SearchQuick() {
  const t = useT();

  return (
    <>
      {voiceSearchSupported() && (
        <SwitchRow name="search.voice" title={t('search.settings.voice_search')} />
      )}

      <SwitchRow name="search.focus" title={t('search.settings.focus')} />
    </>
  );
}

export function SearchOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="search.enabled">
        <Search preview />
      </WidgetPreview>

      <PreferencesWrapper setting="search.enabled">
        <Group>
          <SearchQuick />
          <ZoomRow name="search.zoom" />
        </Group>

        <Group>
          <Row
            icon={<InfoIcon />}
            title={t('search.settings.chrome_policy.title')}
            description={t('search.settings.chrome_policy.description')}
          />
        </Group>
      </PreferencesWrapper>
    </>
  );
}

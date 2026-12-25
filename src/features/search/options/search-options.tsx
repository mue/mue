import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';

import { Search } from '@/features/search/search';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const SEARCH_RULES =
  'https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq';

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
  const placeholder = t('search.settings.placeholder');

  return (
    <>
      <WidgetHeader />

      <WidgetPreview setting="search.enabled">
        <Search preview />
      </WidgetPreview>

      <PreferencesWrapper setting="search.enabled">
        <Group>
          <Row
            title={t('search.settings.engine.title')}
            description={
              <>
                {t('search.settings.engine.description')}{' '}
                <a
                  href={SEARCH_RULES}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-ink underline underline-offset-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('search.settings.engine.why')}
                </a>
              </>
            }
          />

          <SearchQuick />

          <Row title={placeholder} reset="search.placeholder">
            <Text
              label={placeholder}
              name="search.placeholder"
              placeholder={t('search.widget.label')}
            />
          </Row>

          <SwitchRow name="search.newTab" title={t('search.settings.open_new')} />

          <SwitchRow name="search.button" title={t('search.settings.button')} />

          <SwitchRow name="search.sums" title={t('search.settings.sums.title')} />

          <ZoomRow name="search.zoom" />
        </Group>

        <WidgetAppearance widget="search" />
      </PreferencesWrapper>
    </>
  );
}

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Notice } from '@/components/settings/notice';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, WidgetScope } from '@/lib/settings';

import { browserCanSearch } from '@/features/search/api';
import { ENGINES, isSearchAddress } from '@/features/search/engines';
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

function ChromeRules() {
  const t = useT();

  return (
    <Notice>
      {t('search.settings.engine')}{' '}
      <a
        href={SEARCH_RULES}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-[4px] text-foreground underline underline-offset-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t('search.settings.engine_why')}
      </a>
    </Notice>
  );
}

function EngineRows() {
  const t = useT();
  const engine = useSetting('search.engine');
  const address = useSetting('search.customUrl');

  const title = t('search.settings.engines.title');
  const addressLabel = t('search.settings.engines.address.title');
  const invalid = address.trim() !== '' && !isSearchAddress(address);

  return (
    <>
      <Row title={title} reset="search.engine">
        <Dropdown
          label={title}
          name="search.engine"
          items={[
            {
              value: 'browser',
              text: t(
                browserCanSearch()
                  ? 'search.settings.engines.browser'
                  : 'search.settings.engines.default',
              ),
            },
            ...ENGINES.map(({ id, name }) => ({ value: id, text: name })),
            { value: 'custom', text: t('search.settings.engines.custom') },
          ]}
        />
      </Row>

      {engine === 'custom' && (
        <Row
          title={addressLabel}
          reset="search.customUrl"
          description={
            invalid ? (
              <span role="alert" className="text-destructive">
                {t('search.settings.engines.address.error')}
              </span>
            ) : (
              t('search.settings.engines.address.description')
            )
          }
        >
          <Text
            label={addressLabel}
            name="search.customUrl"
            placeholder="https://example.com/search?q=%s"
          />
        </Row>
      )}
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

      {import.meta.env.BROWSER === 'chrome' && <ChromeRules />}

      <PreferencesWrapper setting="search.enabled">
        <Group>
          <SearchQuick />

          {import.meta.env.BROWSER !== 'chrome' && (
            <WidgetScope value={null}>
              <EngineRows />
            </WidgetScope>
          )}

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

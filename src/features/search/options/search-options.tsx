import { MdOutlineWarning } from 'react-icons/md';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { WidgetPreview } from '@/components/settings/preview';
import { useT } from '@/lib/i18n';
import { Search } from '@/features/search/search';

const voiceSearchSupported = () =>
  navigator.userAgent.includes('Chrome') && !('InstallTrigger' in window);

export function SearchOptions() {
  const t = useT();

  return (
    <>
      <Header
        title={t('modals.main.settings.sections.search.title')}
        setting="searchBar"
        visibilityToggle
      />
      <WidgetPreview setting="searchBar">
        <Search preview />
      </WidgetPreview>
      <PreferencesWrapper setting="searchBar" visibilityToggle>
        <div className="mb-5 flex flex-row items-center gap-[15px] rounded-[12px] bg-modal px-5 py-2.5 shadow-[0_0_0_1px_var(--modal-active)]">
          <MdOutlineWarning className="min-w-6 rounded-full bg-[linear-gradient(#fff,#ddd)] p-[7px] text-[24px] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]" />
          <div className="flex flex-col">
            <span className="mb-[5px] font-semibold">
              {t('modals.main.settings.sections.search.chrome_policy_title')}
            </span>
            <span>{t('modals.main.settings.sections.search.chrome_policy_warning')}</span>
          </div>
        </div>
        <Row final>
          <Content
            title={t('modals.main.settings.additional_settings')}
            subtitle={t('modals.main.settings.sections.search.additional')}
          />
          <Action>
            {voiceSearchSupported() && (
              <Checkbox
                name="voiceSearch"
                text={t('modals.main.settings.sections.search.voice_search')}
              />
            )}
            <Checkbox
              name="searchFocus"
              text={t('modals.main.settings.sections.search.focus')}
              element=".other"
            />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default SearchOptions;

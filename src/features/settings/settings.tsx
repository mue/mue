import { useEffect, type ComponentProps } from 'react';

import { searchText, useT, type TranslationKey } from '@/lib/i18n';
import type { LazyPage } from '@/lib/lazy-page';
import { preloadPages } from '@/lib/preload-pages';

import { Page } from '@/features/main-modal/components/page';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { settingsSectionKey } from '@/features/main-modal/tab-config';
import {
  About,
  AdvancedOptions,
  AppearanceOptions,
  BackgroundOptions,
  Changelog,
  ExperimentalOptions,
  LanguageOptions,
  NavbarOptions,
  Stats,
  WidgetsSection,
} from '@/features/settings/section-pages';
import { widgetPages } from '@/features/widgets/options/widget-options';
import { WIDGET_TYPE_NAMES } from '@/features/widgets/widget-types';

export type SectionProps = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

const page = 'mx-auto box-border flex min-h-full w-full shrink-0 max-w-[860px] flex-col gap-6 pb-6';

const fullPage = '-mx-8 -mt-6 -mb-8 h-[calc(100%+3.5rem)]';

type Props = Omit<ComponentProps<typeof Tabs>, 'children'> & Omit<SectionProps, 'sectionName'>;

const sections: { label: TranslationKey; name: string; component: LazyPage<SectionProps> }[] = [
  { label: 'widgets.settings.title', name: 'widgets', component: WidgetsSection },
  { label: 'background.settings.title', name: 'background', component: BackgroundOptions },
  { label: 'navbar.settings.title', name: 'navbar', component: NavbarOptions },
  { label: 'settings.appearance.title', name: 'appearance', component: AppearanceOptions },
  { label: 'settings.language.title', name: 'language', component: LanguageOptions },
  { label: 'settings.advanced.title', name: 'advanced', component: AdvancedOptions },
  { label: 'stats.settings.title', name: 'stats', component: Stats },
  { label: 'settings.experimental.title', name: 'experimental', component: ExperimentalOptions },
  { label: 'settings.changelog.title', name: 'changelog', component: Changelog },
  { label: 'settings.about.title', name: 'about', component: About },
];

function Settings({ currentSubSection, onSubSectionChange, ...tabs }: Props) {
  const t = useT();

  useEffect(() => {
    preloadPages([...sections.map(({ component }) => component), ...widgetPages]);
  }, []);

  const keywords = (name: string) => {
    return name === 'widgets'
      ? ['common.appearance', ...WIDGET_TYPE_NAMES.map(settingsSectionKey)]
          .map(searchText)
          .join(' ')
      : searchText(settingsSectionKey(name));
  };

  return (
    <Tabs {...tabs}>
      {sections.map(({ label, name, component: Section }) => (
        <TabPanel key={name} label={t(label)} name={name} keywords={keywords(name)}>
          <Page path={currentSubSection} className={name === 'changelog' ? fullPage : page}>
            <Section
              currentSubSection={currentSubSection}
              onSubSectionChange={onSubSectionChange}
              sectionName={name}
            />
          </Page>
        </TabPanel>
      ))}
    </Tabs>
  );
}

export default Settings;

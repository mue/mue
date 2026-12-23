import { Suspense, lazy, type ComponentProps, type ComponentType } from 'react';

import { searchText, useT, type TranslationKey } from '@/lib/i18n';

import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { settingsSectionKey } from '@/features/main-modal/tab-config';
import { SettingsLoader } from '@/features/settings/settings-loader';
import { WIDGET_TYPE_NAMES } from '@/features/widgets/widget-types';

export type SectionProps = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

const page =
  'mx-auto box-border flex min-h-full w-full shrink-0 max-w-[860px] animate-[fadeIn_0.2s_ease-out_both] flex-col gap-6 pb-6';

const fullPage = '-mx-8 -mt-6 -mb-8 h-[calc(100%+3.5rem)]';

type Props = Omit<ComponentProps<typeof Tabs>, 'children'> & Omit<SectionProps, 'sectionName'>;

const NavbarOptions = lazy(() =>
  import('@/features/navbar/options/navbar-options').then((m) => ({ default: m.NavbarOptions })),
);

const BackgroundOptions = lazy(() =>
  import('@/features/background/options/background-options').then((m) => ({
    default: m.BackgroundOptions,
  })),
);

const Stats = lazy(() =>
  import('@/features/stats/options/stats-options').then((m) => ({ default: m.Stats })),
);

const About = lazy(() =>
  import('@/features/settings/sections/about').then((m) => ({ default: m.About })),
);

const AdvancedOptions = lazy(() =>
  import('@/features/settings/sections/advanced').then((m) => ({ default: m.AdvancedOptions })),
);

const AppearanceOptions = lazy(() =>
  import('@/features/settings/sections/appearance').then((m) => ({ default: m.AppearanceOptions })),
);

const Changelog = lazy(() =>
  import('@/features/settings/sections/changelog').then((m) => ({ default: m.Changelog })),
);

const ExperimentalOptions = lazy(() =>
  import('@/features/settings/sections/experimental').then((m) => ({
    default: m.ExperimentalOptions,
  })),
);

const LanguageOptions = lazy(() =>
  import('@/features/settings/sections/language').then((m) => ({ default: m.LanguageOptions })),
);

const WidgetsSection = lazy(() =>
  import('@/features/widgets/options/widgets-section').then((m) => ({ default: m.WidgetsSection })),
);

const sections: { label: TranslationKey; name: string; component: ComponentType<SectionProps> }[] =
  [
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
          <Suspense fallback={<SettingsLoader />}>
            <div className={name === 'changelog' ? fullPage : page}>
              <Section
                currentSubSection={currentSubSection}
                onSubSectionChange={onSubSectionChange}
                sectionName={name}
              />
            </div>
          </Suspense>
        </TabPanel>
      ))}
    </Tabs>
  );
}

export default Settings;

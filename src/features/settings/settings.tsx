import { Suspense, lazy, type ComponentProps, type ComponentType } from 'react';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { useT, type TranslationKey } from '@/lib/i18n';
import { SettingsLoader } from '@/features/settings/settings-loader';

type SectionProps = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

type Props = Omit<ComponentProps<typeof Tabs>, 'children' | 'sections'> &
  Omit<SectionProps, 'sectionName'>;

const NavbarOptions = lazy(() =>
  import('@/features/navbar/options/navbar-options').then((m) => ({ default: m.NavbarOptions })),
);
const GreetingOptions = lazy(() =>
  import('@/features/greeting/options/greeting-options').then((m) => ({
    default: m.GreetingOptions,
  })),
);
const TimeOptions = lazy(() =>
  import('@/features/time/options/time-options').then((m) => ({ default: m.TimeOptions })),
);
const DateOptions = lazy(() =>
  import('@/features/time/options/date-options').then((m) => ({ default: m.DateOptions })),
);
const QuickLinksOptions = lazy(() =>
  import('@/features/quicklinks/options/quicklinks-options').then((m) => ({
    default: m.QuickLinksOptions,
  })),
);
const QuoteOptions = lazy(() =>
  import('@/features/quote/options/quote-options').then((m) => ({ default: m.QuoteOptions })),
);
const MessageOptions = lazy(() =>
  import('@/features/message/options/message-options').then((m) => ({ default: m.MessageOptions })),
);
const BackgroundOptions = lazy(() =>
  import('@/features/background/options/background-options').then((m) => ({
    default: m.BackgroundOptions,
  })),
);
const SearchOptions = lazy(() =>
  import('@/features/search/options/search-options').then((m) => ({ default: m.SearchOptions })),
);
const WeatherOptions = lazy(() =>
  import('@/features/weather/options/weather-options').then((m) => ({ default: m.WeatherOptions })),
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
const Overview = lazy(() =>
  import('@/features/settings/sections/overview').then((m) => ({ default: m.Overview })),
);

const sections: { label: TranslationKey; name: string; component: ComponentType<SectionProps> }[] =
  [
    { label: 'modals.main.settings.sections.order.title', name: 'order', component: Overview },
    {
      label: 'modals.main.settings.sections.appearance.navbar.title',
      name: 'navbar',
      component: NavbarOptions,
    },
    {
      label: 'modals.main.settings.sections.greeting.title',
      name: 'greeting',
      component: GreetingOptions,
    },
    { label: 'modals.main.settings.sections.time.title', name: 'time', component: TimeOptions },
    {
      label: 'modals.main.settings.sections.quicklinks.title',
      name: 'quicklinks',
      component: QuickLinksOptions,
    },
    { label: 'modals.main.settings.sections.quote.title', name: 'quote', component: QuoteOptions },
    { label: 'modals.main.settings.sections.date.title', name: 'date', component: DateOptions },
    {
      label: 'modals.main.settings.sections.message.title',
      name: 'message',
      component: MessageOptions,
    },
    {
      label: 'modals.main.settings.sections.background.title',
      name: 'background',
      component: BackgroundOptions,
    },
    {
      label: 'modals.main.settings.sections.search.title',
      name: 'search',
      component: SearchOptions,
    },
    {
      label: 'modals.main.settings.sections.weather.title',
      name: 'weather',
      component: WeatherOptions,
    },
    {
      label: 'modals.main.settings.sections.appearance.title',
      name: 'appearance',
      component: AppearanceOptions,
    },
    {
      label: 'modals.main.settings.sections.language.title',
      name: 'language',
      component: LanguageOptions,
    },
    {
      label: 'modals.main.settings.sections.advanced.title',
      name: 'advanced',
      component: AdvancedOptions,
    },
    { label: 'modals.main.settings.sections.stats.title', name: 'stats', component: Stats },
    {
      label: 'modals.main.settings.sections.experimental.title',
      name: 'experimental',
      component: ExperimentalOptions,
    },
    {
      label: 'modals.main.settings.sections.changelog.title',
      name: 'changelog',
      component: Changelog,
    },
    { label: 'modals.main.settings.sections.about.title', name: 'about', component: About },
  ];

export function Settings({ currentSubSection, onSubSectionChange, ...tabs }: Props) {
  const t = useT();

  return (
    <Tabs {...tabs} sections={sections}>
      {sections.map(({ label, name, component: Section }) => (
        <TabPanel key={name} label={t(label)} name={name}>
          <Suspense fallback={<SettingsLoader />}>
            <div className="h-full animate-[fadeIn_0.3s_ease-out_both]">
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

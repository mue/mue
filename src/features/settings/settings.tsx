import { Suspense, lazy, type ComponentProps, type ComponentType } from 'react';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { useT, type TranslationKey } from '@/lib/i18n';
import { SettingsLoader } from '@/features/settings/settings-loader';

export type SectionProps = {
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
    { label: 'settings.order.title', name: 'order', component: Overview },
    {
      label: 'navbar.settings.title',
      name: 'navbar',
      component: NavbarOptions,
    },
    {
      label: 'greeting.settings.title',
      name: 'greeting',
      component: GreetingOptions,
    },
    { label: 'time.settings.title', name: 'time', component: TimeOptions },
    {
      label: 'quicklinks.settings.title',
      name: 'quicklinks',
      component: QuickLinksOptions,
    },
    { label: 'quote.settings.title', name: 'quote', component: QuoteOptions },
    { label: 'date.settings.title', name: 'date', component: DateOptions },
    {
      label: 'message.settings.title',
      name: 'message',
      component: MessageOptions,
    },
    {
      label: 'background.settings.title',
      name: 'background',
      component: BackgroundOptions,
    },
    {
      label: 'search.settings.title',
      name: 'search',
      component: SearchOptions,
    },
    {
      label: 'weather.settings.title',
      name: 'weather',
      component: WeatherOptions,
    },
    {
      label: 'settings.appearance.title',
      name: 'appearance',
      component: AppearanceOptions,
    },
    {
      label: 'settings.language.title',
      name: 'language',
      component: LanguageOptions,
    },
    {
      label: 'settings.advanced.title',
      name: 'advanced',
      component: AdvancedOptions,
    },
    { label: 'stats.settings.title', name: 'stats', component: Stats },
    {
      label: 'settings.experimental.title',
      name: 'experimental',
      component: ExperimentalOptions,
    },
    {
      label: 'settings.changelog.title',
      name: 'changelog',
      component: Changelog,
    },
    { label: 'settings.about.title', name: 'about', component: About },
  ];

function Settings({ currentSubSection, onSubSectionChange, ...tabs }: Props) {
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

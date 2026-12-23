import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';

import type { LazyPage } from '@/lib/lazy-page';
import { preloadPages } from '@/lib/preload-pages';

import { Page } from '@/features/main-modal/components/page';
import {
  About,
  AppearanceOptions,
  BackgroundOptions,
  Changelog,
  ExperimentalOptions,
  GeneralOptions,
  LanguageOptions,
  NavbarOptions,
  Stats,
  WidgetsSection,
} from '@/features/settings/section-pages';
import { widgetPages } from '@/features/widgets/options/widget-options';

export type SectionProps = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

const page = 'mx-auto box-border flex min-h-full w-full shrink-0 max-w-[860px] flex-col gap-6 pb-6';

const fullPage = '-mx-8 -mt-6 -mb-8 h-[calc(100%+3.5rem)]';

const sections: Record<string, LazyPage<SectionProps>> = {
  widgets: WidgetsSection,
  background: BackgroundOptions,
  appearance: AppearanceOptions,
  general: GeneralOptions,
  stats: Stats,
  about: About,
};

const subPages: Record<string, LazyPage<SectionProps>> = {
  'widgets/navbar': NavbarOptions,
  'general/language': LanguageOptions,
  'general/experimental': ExperimentalOptions,
  'about/changelog': Changelog,
};

const openSubSection = (subSection: string | null, sectionName: string) => {
  navigate(`/settings/${sectionName}${subSection ? `/${subSection}` : ''}`);
};

type Props = { section: string; subSection: string | null };

function Settings({ section, subSection }: Props) {
  useEffect(() => {
    preloadPages([...Object.values(sections), ...Object.values(subPages), ...widgetPages]);
  }, []);

  const path = `${section}/${subSection}`;
  const Section = subPages[path] ?? sections[section] ?? WidgetsSection;

  return (
    <Page key={section} path={subSection} className={path === 'about/changelog' ? fullPage : page}>
      <Section
        currentSubSection={subSection}
        onSubSectionChange={openSubSection}
        sectionName={section}
      />
    </Page>
  );
}

export default Settings;

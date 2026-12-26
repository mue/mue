import { Group } from '@/components/settings/group';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { canAskBrowser } from '@/features/quicklinks/api/browser/browser-links';
import { AppLinks } from '@/features/quicklinks/options/app-links';
import { Links } from '@/features/quicklinks/options/links';
import { LookRows } from '@/features/quicklinks/options/look-rows';
import { SourceRows } from '@/features/quicklinks/options/source-rows';
import { SyncPage } from '@/features/quicklinks/options/sync-page';
import type { SectionProps } from '@/features/settings/settings';
import { ShowRow } from '@/features/widgets/options/show-row';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

export function QuickLinksQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const links = useSetting('quicklinks.links');

  return (
    <>
      <PageRow
        title={t('quicklinks.settings.links')}
        value={links.length}
        onClick={() => onSubSectionChange('links', sectionName)}
      />

      <ShowRow type="quicklinks" />
    </>
  );
}

export function QuickLinksOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();

  const own = useSetting('quicklinks.source') === 'links' || !canAskBrowser();

  if (currentSubSection === 'links') {
    return <Links page />;
  }

  if (currentSubSection === 'sync') {
    return <SyncPage />;
  }

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="quicklinks.enabled">
        {own && <Links />}
        {own && <AppLinks />}

        <Group>
          <SourceRows />
          <ShowRow type="quicklinks" />

          <SwitchRow name="quicklinks.newTab" title={t('quicklinks.settings.open_new')} />

          <Row
            title={t('quicklinks.settings.bookmark_sync.title')}
            onClick={() => onSubSectionChange('sync', sectionName)}
          />
        </Group>

        <Group title={t('quicklinks.settings.layout.title')}>
          <LookRows />
        </Group>

        <WidgetAppearance widget="quicklinks" />
      </PreferencesWrapper>
    </>
  );
}

import { TabPanel, Tabs } from '@mue/ui/tabs';
import { MoveIcon } from 'lucide-react';
import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { stickyPageTabs } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import type { SectionProps } from '@/features/settings/settings';
import { useShownWidgets } from '@/features/widgets/api/items';
import { editorPath } from '@/features/widgets/editor/route';
import { Gallery } from '@/features/widgets/gallery/gallery';
import { LayoutIdeas } from '@/features/widgets/gallery/layout-ideas';
import { OnPage } from '@/features/widgets/gallery/on-page';
import { PagePreview } from '@/features/widgets/gallery/page-preview';
import { ReadyLooks } from '@/features/widgets/gallery/ready-looks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';

type Tab = 'page' | 'add';

export function WidgetsSection({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const shown = useShownWidgets();

  const [id, subSection = null] = currentSubSection?.split('/') ?? [];
  const current = shown.find((item) => item.id === id);
  const tab: Tab = id === 'add' ? 'add' : 'page';
  const missing = Boolean(id) && !current && tab === 'page';

  useEffect(() => {
    if (missing) {
      navigate('/settings/widgets', { replace: true });
    }
  }, [missing]);

  const openWidget = (widget: string) => onSubSectionChange(widget, sectionName);

  if (current) {
    return (
      <WidgetOptions
        item={current}
        subSection={subSection}
        onSubSectionChange={(next) =>
          onSubSectionChange(next ? `${current.id}/${next}` : current.id, sectionName)
        }
      />
    );
  }

  return (
    <>
      <Header title={t('widgets.settings.title')}>
        <Button
          onClick={() => navigate(editorPath())}
          icon={<MoveIcon />}
          label={t('widgets.settings.edit_page')}
        />
      </Header>

      <Tabs<Tab>
        label={t('widgets.settings.title')}
        value={tab}
        onChange={(next) => {
          navigate(`/settings/widgets${next === 'add' ? '/add' : ''}`, { replace: true });
        }}
        className={stickyPageTabs}
        tabs={[
          { value: 'page', label: t('widgets.settings.on_page') },
          { value: 'add', label: t('widgets.settings.add') },
        ]}
      >
        <TabPanel
          tabIndex={-1}
          value="page"
          className="flex flex-col gap-8 pt-6 data-[state=inactive]:hidden"
        >
          <div className="grid grid-cols-[3fr_2fr] items-start gap-5 max-md:grid-cols-1">
            <PagePreview onOpen={openWidget} />
            <OnPage onOpen={openWidget} />
          </div>

          <ReadyLooks />
          <LayoutIdeas />
        </TabPanel>

        <TabPanel tabIndex={-1} value="add" className="pt-6">
          <Gallery />
        </TabPanel>
      </Tabs>
    </>
  );
}

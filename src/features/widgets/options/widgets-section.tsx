import { MoveIcon } from 'lucide-react';
import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import type { SectionProps } from '@/features/settings/settings';
import { useShownWidgets } from '@/features/widgets/api/items';
import { editorPath } from '@/features/widgets/editor/route';
import { Gallery } from '@/features/widgets/gallery/gallery';
import { LayoutIdeas } from '@/features/widgets/gallery/layout-ideas';
import { OnPage } from '@/features/widgets/gallery/on-page';
import { WidgetOptions } from '@/features/widgets/options/widget-options';

export function WidgetsSection({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const shown = useShownWidgets();

  const [id, subSection = null] = currentSubSection?.split('/') ?? [];
  const current = shown.find((item) => item.id === id);
  const missing = Boolean(id) && !current;

  useEffect(() => {
    if (missing) {
      navigate('/settings/widgets', { replace: true });
    }
  }, [missing]);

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

      <OnPage onOpen={(widget) => onSubSectionChange(widget, sectionName)} />
      <Gallery />
      <LayoutIdeas />
    </>
  );
}

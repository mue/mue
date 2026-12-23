import { CopyPlusIcon, Trash2Icon } from 'lucide-react';
import { Suspense, useState } from 'react';

import { useT } from '@/lib/i18n';

import { SettingsLoader } from '@/features/settings/settings-loader';
import { duplicateWidget } from '@/features/widgets/api/items';
import { LayoutSection } from '@/features/widgets/editor/layout-section';
import { PanelFrame, type PanelProps } from '@/features/widgets/editor/panel-frame';
import { findSpace } from '@/features/widgets/editor/push';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

export function EditorPanel({ item, ...panel }: PanelProps & { item: WidgetItem }) {
  const t = useT();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const [subSection, setSubSection] = useState<string | null>(null);

  const duplicate = () => {
    const copy = duplicateWidget(item.id);

    if (copy) {
      panel.onSelect(copy);
      findSpace(copy);
    }
  };

  return (
    <PanelFrame
      {...panel}
      title={nameOf(item.id)}
      onBack={subSection !== null && (() => setSubSection(null))}
      actions={[
        { label: t('widgets.settings.duplicate'), icon: CopyPlusIcon, run: duplicate },
        { label: t('common.actions.remove'), icon: Trash2Icon, run: () => remove(item.id) },
      ]}
    >
      {!subSection && <LayoutSection item={item} />}

      <Suspense fallback={<SettingsLoader />}>
        <WidgetOptions item={item} subSection={subSection} onSubSectionChange={setSubSection} />
      </Suspense>
    </PanelFrame>
  );
}

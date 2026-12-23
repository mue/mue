import { CopyPlusIcon, Trash2Icon } from 'lucide-react';
import { Suspense, useState } from 'react';

import { useT } from '@/lib/i18n';

import { SettingsLoader } from '@/features/settings/settings-loader';
import { LayoutSection } from '@/features/widgets/editor/layout-section';
import { PanelFrame, type PanelProps } from '@/features/widgets/editor/panel-frame';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Props = PanelProps & { item: WidgetItem; onSelect: (id: string) => void };

export function EditorPanel({ item, onSelect, ...panel }: Props) {
  const t = useT();
  const nameOf = useWidgetNames();
  const { duplicate, remove } = useWidgetActions();

  const [subSection, setSubSection] = useState<string | null>(null);

  const copyWidget = () => {
    const copy = duplicate(item.id);

    if (copy) {
      onSelect(copy);
    }
  };

  return (
    <PanelFrame
      {...panel}
      title={nameOf(item.id)}
      onBack={subSection !== null && (() => setSubSection(null))}
      actions={[
        { label: t('widgets.settings.duplicate'), icon: CopyPlusIcon, run: copyWidget },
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

import { cn } from 'cn';
import { ArrowLeftIcon, CopyPlusIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useState } from 'react';

import { closeButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { duplicateWidget } from '@/features/widgets/api/items';
import { LayoutSection } from '@/features/widgets/editor/layout-section';
import { PANEL_HEIGHT, PANEL_WIDTH } from '@/features/widgets/editor/size-limits';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Props = {
  item: WidgetItem;
  place: { x: number; y: number };
  hidden: boolean;
  onSelect: (id: string | null) => void;
};

export function EditorPanel({ item, place, hidden, onSelect }: Props) {
  const t = useT();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const [subSection, setSubSection] = useState<string | null>(null);

  const actions = [
    {
      label: t('widgets.settings.duplicate'),
      icon: CopyPlusIcon,
      run: () => onSelect(duplicateWidget(item.id)),
    },
    { label: t('common.actions.remove'), icon: Trash2Icon, run: () => remove(item.id) },
    { label: t('common.actions.close'), icon: XIcon, run: () => onSelect(null) },
  ];

  return (
    <aside
      aria-label={t('widgets.editor.title')}
      inert={hidden}
      style={{
        width: PANEL_WIDTH,
        maxHeight: `min(${PANEL_HEIGHT}px, calc(100vh - 88px))`,
        left: `min(${place.x}px, calc(100vw - ${PANEL_WIDTH + 16}px))`,
        top: place.y,
      }}
      className={cn(
        'settings fixed z-100 box-border flex max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[14px] bg-background text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] ring-1 ring-border transition-opacity duration-150 animate-in fade-in',
        hidden && 'opacity-0',
      )}
    >
      <header className="flex h-11 shrink-0 items-center gap-0.5 border-0 border-b border-solid border-border ps-3 pe-1.5">
        {subSection && (
          <button
            type="button"
            aria-label={t('common.navigation.back')}
            onClick={() => setSubSection(null)}
            className={cn(closeButton, '-ms-2 me-1 rtl:-scale-x-100')}
          >
            <ArrowLeftIcon />
          </button>
        )}

        <h1 className="m-0 min-w-0 flex-1 truncate text-[14px] font-semibold">{nameOf(item.id)}</h1>

        {actions.map(({ label, icon: Icon, run }) => (
          <Hint key={label} label={label}>
            <button type="button" aria-label={label} onClick={run} className={closeButton}>
              <Icon />
            </button>
          </Hint>
        ))}
      </header>

      <div
        data-compact
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto p-3 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]"
      >
        {!subSection && <LayoutSection item={item} />}
        <WidgetOptions item={item} subSection={subSection} onSubSectionChange={setSubSection} />
      </div>
    </aside>
  );
}

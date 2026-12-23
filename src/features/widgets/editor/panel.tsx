import { cn } from 'cn';
import {
  ArrowLeftIcon,
  CopyPlusIcon,
  PanelLeftIcon,
  PanelRightIcon,
  Trash2Icon,
} from 'lucide-react';
import { createElement, useState, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { duplicateWidget, useShownWidgets } from '@/features/widgets/api/items';
import { AddWidgetGrid } from '@/features/widgets/components/add-widget-grid';
import { LayoutSection } from '@/features/widgets/editor/layout-section';
import { editorPath } from '@/features/widgets/editor/route';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES, useWidgetNames } from '@/features/widgets/widget-types';

const heading = 'm-0 text-[14px] font-semibold text-glass-foreground';
const select = (id: string | null) => navigate(editorPath(id), { replace: true });

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Hint label={label}>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent text-[18px] text-glass-foreground transition-colors duration-200 hover:bg-modal-active focus-visible:ring-2 focus-visible:ring-brand"
      >
        {children}
      </button>
    </Hint>
  );
}

function WidgetList() {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();

  return (
    <>
      <p className="m-0 text-[14px] text-glass-muted">{t('widgets.editor.hint')}</p>

      {shown.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className={heading}>{t('widgets.editor.on_page')}</h2>

          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {shown.map(({ id, type }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => select(id)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] border-0 bg-transparent px-3 py-2.5 text-start text-[15px] text-glass-foreground transition-colors duration-200 [font-family:inherit] hover:bg-modal-active focus-visible:bg-modal-active"
                >
                  {createElement(WIDGET_TYPES[type].icon, {
                    className: 'shrink-0 text-[18px] text-glass-muted',
                  })}

                  <span className="truncate">{nameOf(id)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className={heading}>{t('widgets.settings.add')}</h2>
        <AddWidgetGrid onAdd={select} />
      </section>
    </>
  );
}

function SelectedWidget({ item }: { item: WidgetItem }) {
  const [subSection, setSubSection] = useState<string | null>(null);
  const t = useT();

  return (
    <>
      {subSection ? (
        <div>
          <Button
            type="settings"
            onClick={() => setSubSection(null)}
            icon={<ArrowLeftIcon />}
            label={t('common.navigation.back')}
          />
        </div>
      ) : (
        <LayoutSection item={item} />
      )}

      <div data-compact>
        <WidgetOptions item={item} subSection={subSection} onSubSectionChange={setSubSection} />
      </div>
    </>
  );
}

export function EditorPanel({ item }: { item: WidgetItem | undefined }) {
  const t = useT();
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const [side, setSide] = useState<'left' | 'right'>('right');

  const duplicate = (id: string) => select(duplicateWidget(id));

  return (
    <aside
      aria-label={t('widgets.editor.title')}
      className={cn(
        'settings fixed inset-y-4 z-51 box-border flex w-[372px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[12px] bg-background text-glass-foreground shadow-[0_0_20px_rgb(0_0_0/30%)] duration-200 animate-in fade-in',
        side === 'right' ? 'right-4' : 'left-4',
      )}
    >
      <header className="flex items-center gap-1 border-0 border-b border-solid border-sidebar-border p-3">
        {item && (
          <IconButton label={t('common.navigation.back')} onClick={() => select(null)}>
            <ArrowLeftIcon />
          </IconButton>
        )}

        <h1 className="m-0 min-w-0 flex-1 truncate px-1.5 text-[17px] font-semibold">
          {item ? nameOf(item.id) : t('widgets.editor.title')}
        </h1>

        {item && (
          <>
            <IconButton label={t('widgets.settings.duplicate')} onClick={() => duplicate(item.id)}>
              <CopyPlusIcon />
            </IconButton>

            <IconButton label={t('common.actions.remove')} onClick={() => remove(item.id)}>
              <Trash2Icon />
            </IconButton>
          </>
        )}

        <IconButton
          label={t('widgets.editor.switch_side')}
          onClick={() => setSide(side === 'right' ? 'left' : 'right')}
        >
          {side === 'right' ? <PanelLeftIcon /> : <PanelRightIcon />}
        </IconButton>

        <Button type="settings" onClick={() => navigate('/')} label={t('widgets.editor.done')} />
      </header>

      <div className="flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto p-4">
        {item ? <SelectedWidget key={item.id} item={item} /> : <WidgetList />}
      </div>
    </aside>
  );
}

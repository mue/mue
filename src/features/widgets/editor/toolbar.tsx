import { cn } from 'cn';
import { PlusIcon, Redo2Icon, Undo2Icon } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { closeButton } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { AddWidgetGrid } from '@/features/widgets/components/add-widget-grid';
import type { Undo } from '@/features/widgets/editor/undo';

const surface = 'bg-background text-foreground ring-1 ring-border';

type Props = {
  undo: Undo;
  top: boolean;
  inset: 'left' | 'right' | null;
  hidden: boolean;
  showHint: boolean;
  onAdd: (id: string) => void;
};

export function EditorToolbar({ undo, top, inset, hidden, showHint, onAdd }: Props) {
  const t = useT();
  const { past, future } = useStore(undo.steps);
  const [adding, setAdding] = useState(false);

  const steps = [
    { label: t('widgets.editor.undo'), icon: Undo2Icon, run: undo.undo, off: !past.length },
    { label: t('widgets.editor.redo'), icon: Redo2Icon, run: undo.redo, off: !future.length },
  ];

  return (
    <div
      inert={hidden}
      className={cn(
        'settings pointer-events-none fixed inset-x-0 z-100 flex items-center gap-2.5 px-4 transition-[opacity,padding] duration-200',
        top ? 'top-4 flex-col' : 'bottom-4 flex-col-reverse',
        inset === 'left' && 'max-[1000px]:pl-[320px]',
        inset === 'right' && 'max-[1000px]:pr-[320px]',
        hidden && 'opacity-0',
      )}
    >
      <div
        role="toolbar"
        aria-label={t('widgets.editor.title')}
        className={cn(
          surface,
          'pointer-events-auto flex items-center gap-1 rounded-[14px] p-1.5 shadow-[0_12px_32px_-12px_rgb(0_0_0/60%)]',
        )}
      >
        <Popover.Root open={adding} onOpenChange={setAdding}>
          <Popover.Trigger className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border-0 bg-transparent px-3 text-[14px] font-medium whitespace-nowrap text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-secondary">
            <PlusIcon className="text-[16px]" />
            {t('widgets.settings.add')}
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              data-compact
              side={top ? 'bottom' : 'top'}
              sideOffset={14}
              collisionPadding={16}
              aria-label={t('widgets.settings.add')}
              className={cn(
                surface,
                'settings z-101 box-border w-[288px] max-w-[calc(100vw-32px)] rounded-[14px] p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
              )}
            >
              <AddWidgetGrid
                onAdd={(id) => {
                  setAdding(false);
                  onAdd(id);
                }}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        <span aria-hidden className="mx-1 h-5 w-px bg-border" />

        {steps.map(({ label, icon: Icon, run, off }) => (
          <Hint key={label} label={label}>
            <button
              type="button"
              aria-label={label}
              aria-disabled={off}
              onClick={run}
              className={cn(
                closeButton,
                'size-9 rounded-[10px] rtl:-scale-x-100',
                off && 'cursor-default opacity-35 hover:bg-transparent',
              )}
            >
              <Icon />
            </button>
          </Hint>
        ))}

        <span className="ms-1 flex">
          <Button type="primary" onClick={() => navigate('/')} label={t('widgets.editor.done')} />
        </span>
      </div>

      {showHint && !adding && (
        <p className="m-0 rounded-full bg-black/45 px-3.5 py-1.5 text-center text-[13px]! text-white backdrop-blur-md">
          {t('widgets.editor.hint')}
        </p>
      )}
    </div>
  );
}

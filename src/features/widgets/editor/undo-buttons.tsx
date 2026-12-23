import { cn } from 'cn';
import { Redo2Icon, Undo2Icon } from 'lucide-react';
import { useStore } from 'zustand';

import { closeButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { widgetUndo } from '@/features/widgets/editor/undo';

export function UndoButtons() {
  const t = useT();
  const { past, future } = useStore(widgetUndo.steps);

  const steps = [
    {
      label: t('widgets.editor.undo'),
      icon: Undo2Icon,
      run: widgetUndo.undo,
      off: !past.length,
    },
    {
      label: t('widgets.editor.redo'),
      icon: Redo2Icon,
      run: widgetUndo.redo,
      off: !future.length,
    },
  ];

  return steps.map(({ label, icon: Icon, run, off }) => (
    <Hint key={label} label={label}>
      <button
        type="button"
        aria-label={label}
        aria-disabled={off}
        onClick={run}
        className={cn(
          closeButton,
          'rtl:-scale-x-100',
          off && 'cursor-default opacity-35 hover:bg-transparent',
        )}
      >
        <Icon />
      </button>
    </Hint>
  ));
}

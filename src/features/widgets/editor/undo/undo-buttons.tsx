import { IconButton } from '@mue/ui/button';
import { Redo2Icon, Undo2Icon } from 'lucide-react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';

import { widgetUndo } from '@/features/widgets/editor/undo/undo';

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
    <IconButton
      key={label}
      variant="ghost"
      size="sm"
      label={label}
      disabled={off}
      onClick={run}
      className="rtl:-scale-x-100"
    >
      <Icon />
    </IconButton>
  ));
}

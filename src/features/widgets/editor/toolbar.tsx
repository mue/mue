import { useT } from '@/lib/i18n';

import { UndoButtons } from '@/features/widgets/editor/undo/undo-buttons';

export function Toolbar() {
  const t = useT();
  const title = t('widgets.editor.title');

  return (
    <div
      role="toolbar"
      aria-label={title}
      className="settings fixed end-4 bottom-4 z-100 flex items-center gap-0.5 rounded-[14px] bg-background py-1.5 ps-3.5 pe-1.5 text-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/60%)] ring-1 ring-border duration-150 animate-in fade-in"
    >
      <span className="me-2 text-[14px] font-semibold">{title}</span>
      <UndoButtons />
    </div>
  );
}

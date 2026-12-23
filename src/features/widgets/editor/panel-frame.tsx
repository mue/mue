import { cn } from 'cn';
import { ArrowLeftIcon, XIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { closeButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { PANEL_HEIGHT, PANEL_WIDTH } from '@/features/widgets/editor/size-limits';
import { UndoButtons } from '@/features/widgets/editor/undo-buttons';

type Action = { label: string; icon: LucideIcon; run: () => void };

export type PanelProps = {
  place: { x: number; y: number };
  hidden: boolean;
};

type Props = PanelProps & {
  title: string;
  actions?: Action[];
  onBack?: (() => void) | false;
  children: ReactNode;
};

export function PanelFrame({ title, actions = [], place, hidden, onBack, children }: Props) {
  const t = useT();
  const close = { label: t('common.actions.close'), icon: XIcon, run: () => navigate('/') };

  return (
    <aside
      aria-label={t('widgets.editor.title')}
      inert={hidden}
      style={{
        width: PANEL_WIDTH,
        maxHeight: `min(${PANEL_HEIGHT}px, calc(100vh - 32px))`,
        left: `min(${place.x}px, calc(100vw - ${PANEL_WIDTH + 16}px))`,
        top: place.y,
      }}
      className={cn(
        'settings fixed z-100 box-border flex max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[14px] bg-background text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] ring-1 ring-border transition-opacity duration-150 animate-in fade-in',
        hidden && 'opacity-0',
      )}
    >
      <header className="flex h-11 shrink-0 items-center gap-0.5 border-0 border-b border-solid border-border ps-3 pe-1.5">
        {onBack && (
          <button
            type="button"
            aria-label={t('common.navigation.back')}
            onClick={onBack}
            className={cn(closeButton, '-ms-2 me-1 rtl:-scale-x-100')}
          >
            <ArrowLeftIcon />
          </button>
        )}

        <h1 className="m-0 min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</h1>

        <UndoButtons />

        {[...actions, close].map(({ label, icon: Icon, run }) => (
          <Hint key={label} label={label}>
            <button type="button" aria-label={label} onClick={run} className={closeButton}>
              <Icon />
            </button>
          </Hint>
        ))}
      </header>

      <div
        data-compact
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto p-3"
      >
        {children}
      </div>
    </aside>
  );
}

import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { isReloading } from '@/lib/loading/reload-after-update';
import { settingsStore } from '@/lib/settings';

import { useWidgetActions } from '@/features/widgets/hooks';
import type { WidgetItem } from '@/features/widgets/settings';

function Broken({ id }: { id: string }) {
  const t = useT();
  const { remove } = useWidgetActions();

  return (
    <div
      role="alert"
      className="glass flex w-[300px] max-w-full flex-col items-start gap-3 p-4 text-start text-[14px]"
    >
      {t('widgets.broken')}

      <button
        type="button"
        onClick={() => remove(id)}
        className="cursor-pointer rounded-(--radius-control) border-0 bg-glass-foreground/10 px-3 py-1.5 text-[13px] font-medium text-glass-foreground [font-family:inherit] hover:bg-glass-foreground/20 focus-visible:ring-2 focus-visible:ring-glass-foreground"
      >
        {t('common.actions.remove')}
      </button>
    </div>
  );
}

type Props = { item: WidgetItem; quiet?: boolean; children: ReactNode };

export function WidgetBoundary({ item, quiet, children }: Props) {
  const settings = useStore(settingsStore, (state) => item.settings ?? state[item.type]);

  return (
    <ErrorBoundary
      resetKeys={[item, settings]}
      onError={(error) => console.error(`Could not show the ${item.type} widget:`, error)}
      fallbackRender={() => (quiet || isReloading() ? null : <Broken id={item.id} />)}
    >
      {children}
    </ErrorBoundary>
  );
}

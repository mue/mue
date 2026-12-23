import { RefreshCwIcon, XIcon } from 'lucide-react';

import { closeButton } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

export function ReminderInfo({ visible, onHide }: { visible: boolean; onHide: () => void }) {
  const t = useT();

  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-3 border-0 border-b border-solid border-border bg-card px-4 py-2"
    >
      <span className="min-w-0 flex-1 text-[14px] text-foreground">
        {t('settings.reminder.message')}
      </span>

      <Button
        onClick={() => window.location.reload()}
        icon={<RefreshCwIcon />}
        label={t('app.tab_error.refresh')}
      />

      <button
        type="button"
        onClick={onHide}
        aria-label={t('common.actions.close')}
        className={closeButton}
      >
        <XIcon />
      </button>
    </div>
  );
}

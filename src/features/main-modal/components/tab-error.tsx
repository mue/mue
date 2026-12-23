import { useState } from 'react';
import { CircleAlertIcon, RefreshCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { reportError } from '@/lib/report-error';
import { emptyItems, subtitleStyle } from '@/components/classes';
import { EmptyState } from '@/components/ui/empty-state';

export function TabError({ error }: { error: unknown }) {
  const t = useT();
  const [reported, setReported] = useState(false);

  return (
    <EmptyState
      className={emptyItems}
      icon={<CircleAlertIcon />}
      title={t('app.tab_error.title')}
      description={t('app.tab_error.message')}
    >
      <div className="flex flex-row items-center gap-[30px]">
        {reported ? (
          <span className={subtitleStyle}>{t('app.tab_error.sent')}</span>
        ) : (
          <Button
            type="settings"
            icon={<CircleAlertIcon />}
            label={t('app.tab_error.report')}
            onClick={async () => {
              await reportError(error);
              setReported(true);
            }}
          />
        )}
        <Button
          type="settings"
          icon={<RefreshCwIcon />}
          label={t('app.tab_error.refresh')}
          onClick={() => window.location.reload()}
        />
      </div>
    </EmptyState>
  );
}

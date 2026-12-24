import { FlagIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { BUG_REPORT } from '@/config/constants';
import { useT } from '@/lib/i18n';

export function ReportButton({ title }: { title: string }) {
  const t = useT();

  return (
    <Button
      type="icon"
      onClick={() =>
        window.open(`${BUG_REPORT}&title=${encodeURIComponent(`${title}: `)}`, '_blank')
      }
      icon={<FlagIcon />}
      tooltipTitle={t('settings.header.report_issue')}
    />
  );
}

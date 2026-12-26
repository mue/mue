import { CircleAlertIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

type Props = { title: string; onRetry: () => void; className?: string };

export function LoadFailed({ title, onRetry, className }: Props) {
  const t = useT();

  return (
    <EmptyState
      role="alert"
      className={className}
      icon={<CircleAlertIcon />}
      title={title}
      description={t('marketplace.shelf.check_connection')}
    >
      <Button onClick={onRetry} label={t('news.widget.try_again')} />
    </EmptyState>
  );
}

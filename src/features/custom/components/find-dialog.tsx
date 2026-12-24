import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

import { recipeOf } from '@/features/custom/api/recipe';
import { WidgetDialog } from '@/features/custom/components/widget-dialog';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { packId } from '@/features/marketplace/library';

export function FindDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT();

  const { data, isLoading } = useQuery({
    queryKey: ['marketplace', 'find', id],
    queryFn: () => fetchMarketplaceItem(encodeURIComponent(id)),
    retry: false,
  });

  const recipe = recipeOf(data);

  if (data && recipe && packId(data) === id) {
    return <WidgetDialog pack={data} recipe={recipe} toLibrary onClose={onClose} />;
  }

  return (
    <div className={cn(smallModal, 'w-[400px]')}>
      <ModalHeader title={t('custom.settings.title')} onClose={onClose} />

      <span role="status" className={subtitleStyle}>
        {isLoading ? t('app.loading') : t('custom.widget.not_found')}
      </span>

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.close')} />
      </div>
    </div>
  );
}

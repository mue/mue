import { type ComponentProps, Suspense, useState } from 'react';

import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { lazyPage } from '@/lib/loading/lazy-page';

const ShareModal = lazyPage(() =>
  import('@/components/modals/share-modal').then((module) => module.ShareModal),
);

type Props = Omit<ComponentProps<typeof ShareModal>, 'modalClose'> & {
  open: boolean;
  onClose: () => void;
};

export function ShareDialog({ open, onClose, ...share }: Props) {
  const t = useT();

  const [used, setUsed] = useState(false);

  if (open && !used) {
    setUsed(true);
  }

  if (!used) {
    return null;
  }

  return (
    <Modal open={open} onClose={onClose} title={t('quote.widget.share')}>
      <Suspense fallback={null}>
        <ShareModal {...share} modalClose={onClose} />
      </Suspense>
    </Modal>
  );
}

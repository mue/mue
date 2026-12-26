import { smallModal, subtitleStyle } from '@/components/classes';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

export function SideloadFailedModal({
  modalClose,
  reason,
}: {
  modalClose: () => void;
  reason: string;
}) {
  const t = useT();

  return (
    <div className={smallModal}>
      <ModalHeader title={t('marketplace.library.sideload.failed')} onClose={modalClose} />
      <span className={subtitleStyle}>{reason}</span>
    </div>
  );
}

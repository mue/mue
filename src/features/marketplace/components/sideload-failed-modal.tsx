import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { smallModal, subtitleStyle } from '@/components/classes';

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
      <ModalHeader title={t('app.tab_error.title')} onClose={modalClose} />
      <span>{t('marketplace.library.sideload.failed')}</span>
      <span className={subtitleStyle}>{reason}</span>
    </div>
  );
}

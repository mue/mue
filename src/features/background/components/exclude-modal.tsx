import { MdDone } from 'react-icons/md';
import { ConfirmModal } from '@/components/modals/confirm-modal';
import { useT } from '@/lib/i18n';
import { updateSetting } from '@/lib/settings';

type Props = {
  modalClose: () => void;
  info: { pun?: string; url?: unknown; category?: string };
};

export function ExcludeModal({ modalClose, info }: Props) {
  const t = useT();

  const exclude = () => {
    const key = info.pun ?? info.url;
    if (typeof key === 'string') {
      updateSetting('background.exclude', (excluded) => [...excluded, key].slice(-50));
    }
    modalClose();
  };

  return (
    <ConfirmModal
      title={t('settings.advanced.reset.title')}
      description={t('background.widget.exclude.question', { category: info.category ?? '' })}
      icon={<MdDone />}
      label={t('common.actions.confirm')}
      onConfirm={exclude}
      modalClose={modalClose}
    />
  );
}

export default ExcludeModal;

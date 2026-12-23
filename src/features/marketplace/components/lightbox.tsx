import { useEffect } from 'react';
import { MdClose } from 'react-icons/md';
import Modal from 'react-modal';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';

type Props = { img: string | null; onClose: () => void };

export function Lightbox({ img, onClose }: Props) {
  const t = useT();

  useEffect(() => {
    if (img) variables.stats.postEvent('modal', 'Opened lightbox');
  }, [img]);

  return (
    <Modal
      closeTimeoutMS={300}
      onRequestClose={onClose}
      isOpen={img !== null}
      className="Modal m-auto max-w-[60%] bg-none! shadow-none!"
      overlayClassName="Overlay"
      ariaHideApp={false}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.actions.close')}
        className="grid cursor-pointer place-items-center rounded-[12px] border-none bg-transparent p-[0.5em] text-[24px] text-white outline-none transition duration-500 [text-shadow:0_0_20px_rgb(0_0_0/30%)] hover:bg-modal-active [&_svg]:text-[2em]"
      >
        <MdClose />
      </button>
      {img && (
        <img
          src={getProxiedImageUrl(img)}
          className="h-auto w-full"
          draggable={false}
          alt={t('common.alt_text.screenshot')}
        />
      )}
    </Modal>
  );
}

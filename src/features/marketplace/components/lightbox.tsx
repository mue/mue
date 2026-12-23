import { XIcon } from 'lucide-react';
import { useEffect } from 'react';

import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';

import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

type Props = { img: string | null; onClose: () => void };

export function Lightbox({ img, onClose }: Props) {
  const t = useT();

  useEffect(() => {
    if (img) {
      postEvent('modal', 'Opened lightbox');
    }
  }, [img]);

  return (
    <Modal
      open={img !== null}
      onClose={onClose}
      title={t('common.alt_text.screenshot')}
      className="m-auto max-w-[60%] bg-none! shadow-none! ring-0!"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.actions.close')}
        className="grid cursor-pointer place-items-center rounded-[12px] border-none bg-transparent p-[0.5em] text-[24px] text-white outline-none transition duration-500 [text-shadow:0_0_20px_rgb(0_0_0/30%)] hover:bg-modal-active [&_svg]:text-[2em]"
      >
        <XIcon />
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

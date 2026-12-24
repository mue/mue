import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Hint } from '@/components/ui/hint';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';

import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

type Props = { img: string | null; onClose: () => void };

function Photo({ url }: { url: string }) {
  const t = useT();
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && <div className="spinner absolute text-white" />}

      <img
        src={getProxiedImageUrl(url)}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          'max-h-full max-w-full rounded-[12px] object-contain transition-opacity duration-300 ease-out',
          !loaded && 'opacity-0',
        )}
        draggable={false}
        alt={t('common.alt_text.screenshot')}
      />
    </>
  );
}

export function Lightbox({ img, onClose }: Props) {
  const t = useT();
  const [shown, setShown] = useState(img);

  if (img && img !== shown) {
    setShown(img);
  }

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
      className="rounded-none shadow-none ring-0"
      overlayClassName="bg-black/85"
    >
      <div
        onClick={(event) => event.target === event.currentTarget && onClose()}
        className="box-border flex h-screen w-screen items-center justify-center p-16"
      >
        {shown && <Photo key={shown} url={shown} />}
      </div>

      <Hint label={t('common.actions.close')}>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.actions.close')}
          className="absolute end-4 top-4 grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-black/50 p-0 text-[20px] text-white transition-colors duration-150 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white"
        >
          <XIcon />
        </button>
      </Hint>
    </Modal>
  );
}

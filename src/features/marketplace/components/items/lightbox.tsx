import { IconButton } from '@mue/ui/button';
import { packActionStyles } from '@mue/ui/pack-card';
import { Skeleton } from '@mue/ui/skeleton';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { lateFade } from '@/components/classes';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';

import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

type Props = { img: string | null; onClose: () => void };

function Photo({ url }: { url: string }) {
  const t = useT();
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && (
        <div className={cn('absolute w-[min(960px,80vw)]', lateFade)}>
          <Skeleton className="aspect-[3/2] max-h-[80vh] w-full rounded-[12px] bg-white/10" />
        </div>
      )}

      <img
        src={getProxiedImageUrl(url)}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          'relative max-h-full max-w-full rounded-[12px] object-contain transition-opacity duration-300 ease-out',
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
      <div className="relative box-border flex h-screen w-screen items-center justify-center p-16">
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          onClick={onClose}
          className="absolute inset-0 cursor-default border-0 bg-transparent"
        />

        {shown && <Photo key={shown} url={shown} />}
      </div>

      <IconButton
        variant="ghost"
        label={t('common.actions.close')}
        onClick={onClose}
        className={cn(packActionStyles, 'absolute end-4 top-4 size-9 text-[18px]')}
      >
        <XIcon />
      </IconButton>
    </Modal>
  );
}

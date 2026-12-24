import { Skeleton } from '@mue/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

import videoCheck from '@/features/background/media/video-check';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { smallImage } from '@/features/marketplace/api/small-image';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { packId, packName } from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';

type Photo = string | { url?: string | { default?: string } };
type Quote = { quote?: string; author?: string };

const PHOTOS = 6;
const QUOTES = 4;
const WIDTH = 320;

const photoGrid = 'grid grid-cols-3 gap-2';
const photoTile = 'aspect-[4/3] w-full rounded-[8px]';

const addressOf = (photo: Photo) => {
  const url = typeof photo === 'string' ? photo : photo.url;

  return (typeof url === 'string' ? url : url?.default) ?? '';
};

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

function Photos({ pack }: { pack: MarketplaceItem }) {
  const addresses = ((pack.photos ?? []) as Photo[])
    .map(addressOf)
    .filter((url) => url && !videoCheck(url))
    .slice(0, PHOTOS);

  return (
    addresses.length > 0 && (
      <div className={photoGrid}>
        {addresses.map((url) => (
          <img
            key={url}
            src={getProxiedImageUrl(smallImage(url, WIDTH))}
            alt=""
            loading="lazy"
            draggable={false}
            className={cn(photoTile, 'bg-muted object-cover')}
          />
        ))}
      </div>
    )
  );
}

function Quotes({ pack }: { pack: MarketplaceItem }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {((pack.quotes ?? []) as Quote[]).slice(0, QUOTES).map(({ quote, author }) => (
        <li key={quote} className="rounded-[10px] bg-muted px-3.5 py-3 text-[14px]">
          <span className="line-clamp-3">{quote}</span>

          {author && <span className="mt-1 block text-[13px] text-muted-foreground">{author}</span>}
        </li>
      ))}
    </ul>
  );
}

function Placeholders({ photos }: { photos: boolean }) {
  return photos ? (
    <div className={photoGrid}>
      {times(PHOTOS).map((index) => (
        <Skeleton key={index} className={photoTile} />
      ))}
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      {times(QUOTES).map((index) => (
        <Skeleton key={index} className="h-17 rounded-[10px]" />
      ))}
    </div>
  );
}

export function PackDialog({ item, onClose }: { item: MarketplaceItem; onClose: () => void }) {
  const t = useT();
  const addPack = useAddPack();

  const { data: pack = item, isPending } = useQuery({
    queryKey: ['marketplace', 'inside', packId(item)],
    queryFn: () => fetchMarketplaceItem(packId(item)),
  });

  const photos = typeKeys[item.type] === 'photo_packs';

  const add = () => {
    onClose();
    void addPack(item);
  };

  return (
    <div className={cn(smallModal, 'max-h-[90dvh] w-[480px] overflow-y-auto')}>
      <ModalHeader title={packName(item)} onClose={onClose} />

      <span className={subtitleStyle}>
        {[item.author && t('marketplace.by', { author: item.author }), pack.description]
          .filter(Boolean)
          .join(' · ')}
      </span>

      {isPending && !item.api_enabled ? (
        <Placeholders photos={photos} />
      ) : photos ? (
        <Photos pack={pack} />
      ) : (
        <Quotes pack={pack} />
      )}

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />
        <Button type="primary" onClick={add} icon={<PlusIcon />} label={t('common.actions.add')} />
      </div>
    </div>
  );
}

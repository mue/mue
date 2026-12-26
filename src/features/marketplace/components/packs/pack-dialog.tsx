import { Skeleton } from '@mue/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { PlusIcon } from 'lucide-react';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { times } from '@/utils/values/times';

import { renewAPIPack } from '@/features/background/api/packs/photo-pack-api';
import videoCheck from '@/features/background/media/files/video-check';
import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { smallImage } from '@/features/marketplace/api/images/small-image';
import { itemQuery } from '@/features/marketplace/api/item';
import { LoadFailed } from '@/features/marketplace/components/states/load-failed';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { packId, packName, replacePack } from '@/features/marketplace/library';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { Facts } from '@/features/setups/components/facts';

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
        <li
          key={quote}
          className="[unicode-bidi:plaintext] rounded-[10px] bg-muted px-3.5 py-3 text-[14px]"
        >
          <span className="line-clamp-3">{quote}</span>

          {author && <span className="mt-1 block text-[13px] text-muted-foreground">{author}</span>}
        </li>
      ))}
    </ul>
  );
}

function Placeholders({ photos }: { photos: boolean }) {
  const label = useT()('app.loading');

  return photos ? (
    <div role="status" aria-label={label} className={photoGrid}>
      {times(PHOTOS).map((index) => (
        <Skeleton key={index} className={photoTile} />
      ))}
    </div>
  ) : (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      {times(QUOTES).map((index) => (
        <Skeleton key={index} className="h-17 rounded-[10px]" />
      ))}
    </div>
  );
}

type Props = { item: MarketplaceItem; update?: string; onClose: () => void };

export function PackDialog({ item, update, onClose }: Props) {
  const t = useT();
  const addPack = useAddPack();

  const { data, isError, refetch } = useQuery({
    ...itemQuery(packId(item)),
    enabled: !item.api_enabled,
  });

  const name = packName(item);
  const photos = typeKeys[item.type] === 'photo_packs';

  const confirm = () => {
    onClose();

    if (update === undefined) {
      void addPack(item);
      return;
    }

    replacePack(item);
    renewAPIPack(packId(item));
  };

  const inside = () => {
    if (item.api_enabled) {
      return <p className="m-0 text-[14px]">{t('marketplace.shelf.live_photos')}</p>;
    }

    if (isError) {
      return (
        <LoadFailed title={t('marketplace.shelf.pack_failed')} onRetry={() => void refetch()} />
      );
    }

    if (!data) {
      return <Placeholders photos={photos} />;
    }

    return photos ? <Photos pack={data} /> : <Quotes pack={data} />;
  };

  return (
    <div className={cn(smallModal, 'w-[480px]')}>
      <ModalHeader
        title={update === undefined ? name : t('custom.dialog.update_title', { name })}
        onClose={onClose}
      />

      <span className={subtitleStyle}>
        {[item.author && t('marketplace.by', { author: item.author }), (data ?? item).description]
          .filter(Boolean)
          .join(' · ')}
      </span>

      {inside()}
      {update && <Facts facts={[{ label: t('custom.dialog.new_sites'), value: update }]} />}

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={confirm}
          icon={update === undefined ? <PlusIcon /> : undefined}
          label={t(update === undefined ? 'common.actions.add' : 'custom.dialog.update')}
        />
      </div>
    </div>
  );
}

import { cn } from 'cn';
import { UserIcon } from 'lucide-react';
import { useState } from 'react';

import { Hint } from '@/components/ui/hint';

import { PackTile } from '@/features/marketplace/components/pack-icon';
import { findPack, useLibrary } from '@/features/marketplace/library';
import type { QuoteData } from '@/features/quote/api/quote-loader';

const layer = 'absolute inset-0 size-full';

function Portrait({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={url}
      alt=""
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={cn(
        layer,
        'object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none',
        !loaded && 'opacity-0',
      )}
    />
  );
}

export function AuthorImage({ quote, className }: { quote: QuoteData; className?: string }) {
  const { authorimg, authorimglicense, fallbackauthorimg, needsAuthorData, packId } = quote;
  const pack = useLibrary((library) => (packId ? findPack(packId, library) : undefined));

  const packIcon = Boolean(fallbackauthorimg && pack && !needsAuthorData);
  const portrait = authorimg && authorimg !== fallbackauthorimg ? authorimg : null;

  const image = (
    <div
      className={cn(
        'author-img relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-glass-foreground/10 text-[20px] text-glass-muted',
        className,
      )}
    >
      {packIcon && pack ? (
        <PackTile item={pack} className={cn(layer, 'rounded-none')} />
      ) : (
        <UserIcon />
      )}

      {portrait && <Portrait key={portrait} url={portrait} />}
    </div>
  );

  return portrait && authorimglicense ? <Hint label={authorimglicense}>{image}</Hint> : image;
}

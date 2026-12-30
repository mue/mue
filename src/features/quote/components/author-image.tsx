import { cn } from 'cn';
import { UserIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { SmoothImage } from '@/components/ui/smooth-image';

import { PackTile } from '@/features/marketplace/components/packs/pack-icon';
import { findPack, useLibrary } from '@/features/marketplace/library';
import { PORTRAIT_SIZE, portraitUrl } from '@/features/quote/api/portrait-url';
import type { QuoteData } from '@/features/quote/api/quote-loader';

const layer = 'absolute inset-0 size-full';

type Props = { quote: QuoteData; size?: number; className?: string };

export function AuthorImage({ quote, size = PORTRAIT_SIZE, className }: Props) {
  const { authorimg, authorimglicense, fallbackauthorimg, needsAuthorData, packId } = quote;
  const pack = useLibrary((library) => (packId ? findPack(packId, library) : undefined));

  const packIcon = Boolean(fallbackauthorimg && pack && !needsAuthorData);
  const portrait =
    authorimg && authorimg !== fallbackauthorimg ? portraitUrl(authorimg, size) : null;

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

      {portrait && (
        <SmoothImage
          key={portrait}
          src={portrait}
          alt=""
          draggable={false}
          className={cn(layer, 'object-cover')}
        />
      )}
    </div>
  );

  return portrait && authorimglicense ? <Hint label={authorimglicense}>{image}</Hint> : image;
}

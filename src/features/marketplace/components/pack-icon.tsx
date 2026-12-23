import { cn } from 'cn';
import { useState } from 'react';

import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import type { MarketplaceItem } from '@/features/marketplace/types';

const initials = (name: string) => {
  const words = name.trim().split(/\s+/).slice(0, 2);

  return words
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
};

type Props = { item: MarketplaceItem; className?: string };

export function PackIcon({ item, className }: Props) {
  const [failed, setFailed] = useState(false);

  if (item.icon_url && !failed) {
    return (
      <img
        alt=""
        draggable={false}
        loading="lazy"
        src={getProxiedImageUrl(item.icon_url)}
        onError={() => setFailed(true)}
        className={cn('shrink-0 object-cover', className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center bg-background font-bold text-foreground',
        className,
      )}
    >
      {initials(item.display_name || item.name)}
    </span>
  );
}

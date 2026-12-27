import { packTitleStyles } from '@mue/ui/pack-card';
import { cn } from 'cn';
import { FileUpIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { isFromOutside } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = { item: MarketplaceItem; inList: boolean; onOpen: (item: MarketplaceItem) => void };

export function ItemTitle({ item, inList, onOpen }: Props) {
  const t = useT();
  const name = packTitle(item);

  if (!item.sideload) {
    return (
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={cn(packTitleStyles, inList && 'block max-w-full truncate')}
      >
        {name}
      </button>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[15px] leading-snug font-semibold">
      <span className="truncate">{name}</span>

      {isFromOutside(item) && (
        <Hint label={t('marketplace.library.sideload.added')}>
          <span className="relative z-1 grid shrink-0 text-[14px] text-muted-foreground">
            <FileUpIcon aria-hidden />
            <span className="sr-only">{t('marketplace.library.sideload.added')}</span>
          </span>
        </Hint>
      )}
    </span>
  );
}

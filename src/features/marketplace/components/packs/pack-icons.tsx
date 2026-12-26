import { ImagesIcon, QuoteIcon } from 'lucide-react';

import { PackTile } from '@/features/marketplace/components/packs/pack-icon';
import { packId, useInstalled } from '@/features/marketplace/library';

const icon = 'text-[24px] text-muted-foreground';

export function PackIcons({ type }: { type: 'photos' | 'quotes' }) {
  const packs = useInstalled()
    .filter((item) => item.type === type)
    .slice(0, 3);

  if (packs.length === 0) {
    return type === 'photos' ? <ImagesIcon className={icon} /> : <QuoteIcon className={icon} />;
  }

  return (
    <span className="flex -space-x-2">
      {packs.map((item) => (
        <PackTile key={packId(item)} item={item} className="size-10 ring-2 ring-muted" />
      ))}
    </span>
  );
}

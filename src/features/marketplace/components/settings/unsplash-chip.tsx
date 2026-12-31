import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';

import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';

export const chips = 'grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2';

type Props = {
  name: string;
  picture?: string | null;
  on?: boolean;
  onClick: () => void;
};

export function UnsplashChip({ name, picture, on, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-(--size-control) min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-(--radius-control) border border-solid border-border bg-transparent p-0 pe-3 text-start text-[13px] text-foreground [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
        on && 'border-brand bg-secondary',
      )}
    >
      <span aria-hidden className="h-full w-9 shrink-0 bg-muted">
        {picture && (
          <img src={getProxiedImageUrl(picture)} alt="" className="block size-full object-cover" />
        )}
      </span>

      <span className="min-w-0 flex-1 truncate">{name}</span>
      {on && <CheckIcon aria-hidden className="shrink-0 text-brand-ink" />}
    </button>
  );
}

import { Skeleton } from '@mue/ui/skeleton';
import { cn } from 'cn';
import { CheckIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { SmoothImage } from '@/components/ui/smooth-image';

import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';

export const pictureTiles = 'grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3';

export function TileSkeleton() {
  return <Skeleton className="h-28 rounded-(--radius-control)" />;
}

type Props = {
  name: string;
  note?: string;
  on?: boolean;
  dimmed?: boolean;
  removes?: boolean;
  label?: string;
  onClick?: () => void;
  children?: ReactNode;
};

export function PictureTile(props: Props) {
  const { name, note, on, dimmed, removes, label, onClick, children } = props;
  const Element = onClick ? 'button' : 'div';

  return (
    <Element
      {...(onClick && { type: 'button', onClick, 'aria-pressed': removes ? undefined : on })}
      aria-label={label}
      className={cn(
        'group relative isolate h-28 overflow-hidden rounded-(--radius-control) border-0 bg-muted p-0 text-start ring-1 ring-border [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring',
        onClick && 'cursor-pointer',
        on && 'ring-2 ring-brand',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-0 transition-[filter,scale] duration-300 ease-out group-hover:scale-104 motion-reduce:transition-none',
          dimmed && 'brightness-45 grayscale group-hover:brightness-75',
        )}
      >
        {children}
      </span>

      {on && (
        <span
          aria-hidden
          className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-brand text-primary-foreground"
        >
          <CheckIcon className={cn(removes && 'group-hover:hidden group-focus-visible:hidden')} />

          {removes && <XIcon className="hidden group-hover:block group-focus-visible:block" />}
        </span>
      )}

      <span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-black/80 to-transparent px-2.5 pt-7 pb-2 text-white">
        <span className="truncate text-[13px] font-semibold">{name}</span>
        {note && <span className="truncate text-[12px] text-white/75">{note}</span>}
      </span>
    </Element>
  );
}

export function TileImage({ src }: { src: string | null | undefined }) {
  return src ? (
    <SmoothImage src={getProxiedImageUrl(src)} className="block size-full object-cover" />
  ) : null;
}

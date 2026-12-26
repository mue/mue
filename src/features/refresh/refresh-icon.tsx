import { cn } from 'cn';
import { ImageIcon, QuoteIcon, RefreshCwIcon } from 'lucide-react';
import type { CSSProperties } from 'react';

import type { RefreshTarget } from '@/features/refresh/settings';

const SUBJECTS = { background: ImageIcon, quote: QuoteIcon };

type Props = { target: RefreshTarget; className?: string; style?: CSSProperties };

export function RefreshIcon({ target, className, style }: Props) {
  if (target === 'page' || target === 'quotebackground') {
    return <RefreshCwIcon className={className} style={style} />;
  }

  const Subject = SUBJECTS[target];

  return (
    <span aria-hidden className={cn('relative inline-block size-[1em]', className)} style={style}>
      <Subject className="absolute inset-0 size-full mask-[radial-gradient(circle_at_73%_73%,transparent_34%,black_35%)]" />
      <RefreshCwIcon strokeWidth={3.5} className="absolute top-[48%] left-[48%] size-1/2" />
    </span>
  );
}

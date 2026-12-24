import { ImageIcon, QuoteIcon, RefreshCwIcon, type LucideProps } from 'lucide-react';
import { useId } from 'react';

import type { RefreshTarget } from '@/features/refresh/settings';

const SUBJECTS = { background: ImageIcon, quote: QuoteIcon };

export function RefreshIcon({ target, ...props }: { target: RefreshTarget } & LucideProps) {
  const cutout = useId();

  if (target === 'page' || target === 'quotebackground') {
    return <RefreshCwIcon {...props} />;
  }

  const Subject = SUBJECTS[target];

  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden {...props}>
      <mask id={cutout}>
        <rect width="24" height="24" fill="white" />
        <circle cx="17.5" cy="17.5" r="8.5" fill="black" />
      </mask>

      <g mask={`url(#${cutout})`}>
        <Subject width={24} height={24} />
      </g>

      <RefreshCwIcon x={11.5} y={11.5} width={12} height={12} strokeWidth={3.5} />
    </svg>
  );
}

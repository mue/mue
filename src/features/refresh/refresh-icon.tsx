import { ImageIcon, QuoteIcon, RefreshCwIcon } from 'lucide-react';

import type { RefreshTarget } from '@/features/refresh/settings';

const ICONS = {
  page: RefreshCwIcon,
  background: ImageIcon,
  quote: QuoteIcon,
  quotebackground: RefreshCwIcon,
} satisfies Record<RefreshTarget, typeof RefreshCwIcon>;

export function RefreshIcon({ target, className }: { target: RefreshTarget; className?: string }) {
  const Icon = ICONS[target];

  return <Icon className={className} />;
}

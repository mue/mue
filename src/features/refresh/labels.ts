import type { RefreshTarget } from '@/features/refresh/settings';

export const REFRESH_LABELS = {
  page: 'refresh.widget.reload',
  background: 'refresh.widget.new_background',
  quote: 'refresh.widget.new_quote',
  quotebackground: 'refresh.widget.new_both',
} as const satisfies Record<RefreshTarget, string>;

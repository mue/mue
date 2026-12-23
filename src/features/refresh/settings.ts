export const REFRESH_TARGETS = ['page', 'background', 'quote', 'quotebackground'] as const;

export type RefreshTarget = (typeof REFRESH_TARGETS)[number];

export const refreshSettings = {
  enabled: true,
  zoom: 100,
  hover: false,
  target: 'page' as RefreshTarget,
};

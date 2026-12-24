import { useMemo } from 'react';

import { useSetting } from '@/lib/settings';

import { accentColours } from '@/features/settings/api/contrast';

const resolvedTheme = (theme: 'auto' | 'light' | 'dark') => {
  if (theme !== 'auto') {
    return theme;
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function useFrameLook() {
  const theme = resolvedTheme(useSetting('app.theme'));
  const accent = useSetting('app.accent');

  return useMemo(() => ({ theme, colours: accentColours(accent, theme) }), [theme, accent]);
}

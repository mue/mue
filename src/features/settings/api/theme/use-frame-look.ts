import { useMemo } from 'react';

import { useSetting } from '@/lib/settings';

import { shadeOf, themeColours } from '@/features/settings/api/theme/theme';

export function useFrameLook() {
  const theme = useSetting('app.theme');
  const palette = useSetting('app.palette');
  const accent = useSetting('app.accent');

  return useMemo(() => {
    const app = { theme, palette, accent };

    return {
      theme: shadeOf(app),
      colours: themeColours(app),
      palette: theme === 'custom' ? palette : null,
    };
  }, [theme, palette, accent]);
}

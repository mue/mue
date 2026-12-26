import { useMemo } from 'react';

import { useSetting } from '@/lib/settings';

import { shadeOf, themeColours } from '@/features/settings/api/theme/theme';

export function useFrameLook() {
  const theme = useSetting('app.theme');
  const palette = useSetting('app.palette');
  const accent = useSetting('app.accent');
  const { family } = useSetting('app.settingsFont');
  const source = useSetting('app.fontSource');

  return useMemo(() => {
    const app = { theme, palette, accent };

    return {
      theme: shadeOf(app),
      colours: themeColours(app),
      palette: theme === 'custom' ? palette : null,
      font: family ? { family, source } : null,
    };
  }, [theme, palette, accent, family, source]);
}

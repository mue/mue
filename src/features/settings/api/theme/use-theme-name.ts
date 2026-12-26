import { useSetting } from '@/lib/settings';

import { themeNameOf } from '@/features/settings/api/theme/theme';

export function useThemeName() {
  const theme = useSetting('app.theme');
  const palette = useSetting('app.palette');
  const galleryTheme = useSetting('app.galleryTheme');

  return themeNameOf({ theme, palette, galleryTheme });
}

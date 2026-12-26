import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { toggleFavourite } from '@/features/background/api/shown/favourite';
import type { PhotoInfo } from '@/features/background/media/look/transition';
import { backgroundState } from '@/features/background/state';

export function useFavourite(info: PhotoInfo) {
  const t = useT();
  const type = useSetting('background.type');
  const favourite = useStore(backgroundState, (state) => state.favourite);

  const favourited = Boolean(favourite);

  return {
    hidden: type === 'colour',
    favourited,
    label: favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite'),
    toggle: () => toggleFavourite(info),
  };
}

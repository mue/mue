import { ImagesIcon } from 'lucide-react';

import { photoArrowsSettings } from '@/features/photo-arrows/settings';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const photoArrowsWidget = defineWidget({
  icon: ImagesIcon,
  title: 'photo_arrows.settings.title',
  about: 'photo_arrows.settings.about',
  category: 'custom',
  place: { anchor: 'bottom-right', x: 16, y: 16 },
  defaults: photoArrowsSettings,
  sharing: { zoom: 'look', hover: 'look' },
});

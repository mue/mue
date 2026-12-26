import { MaximizeIcon } from 'lucide-react';

import { maximiseSettings } from '@/features/maximise/settings';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const maximiseWidget = defineWidget({
  icon: MaximizeIcon,
  title: 'maximise.settings.title',
  about: 'maximise.settings.about',
  category: 'custom',
  kind: 'button',
  place: { anchor: 'top-right', x: 118, y: 16 },
  defaults: maximiseSettings,
  sharing: { zoom: 'look', hover: 'look' },
});

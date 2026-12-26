import { RefreshCwIcon } from 'lucide-react';

import { REFRESH_LABELS } from '@/features/refresh/labels';
import { REFRESH_TARGETS, refreshSettings, type RefreshTarget } from '@/features/refresh/settings';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const refreshWidget = defineWidget({
  icon: RefreshCwIcon,
  title: 'refresh.settings.title',
  about: 'refresh.settings.about',
  category: 'custom',
  kind: 'button',
  place: { anchor: 'top-right', x: 67, y: 16 },
  defaults: refreshSettings,
  sharing: { zoom: 'look', hover: 'look', target: 'look' },
  choices: { target: REFRESH_TARGETS },
  titleOf: ({ target }) => {
    return target && target !== 'page'
      ? REFRESH_LABELS[target as RefreshTarget]
      : 'refresh.settings.title';
  },
});

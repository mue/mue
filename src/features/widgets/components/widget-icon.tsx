import { createElement } from 'react';
import { useStore } from 'zustand';

import { readScoped, settingsStore } from '@/lib/settings';

import { RefreshIcon } from '@/features/refresh/refresh-icon';
import type { RefreshTarget } from '@/features/refresh/settings';
import type { WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES } from '@/features/widgets/widget-types';

export function WidgetIcon({ item, className }: { item: WidgetItem; className?: string }) {
  const target = useStore(settingsStore, (state) => readScoped(state, 'refresh.target', item.id));

  return item.type === 'refresh' ? (
    <RefreshIcon target={target as RefreshTarget} className={className} />
  ) : (
    createElement(WIDGET_TYPES[item.type].icon, { className })
  );
}

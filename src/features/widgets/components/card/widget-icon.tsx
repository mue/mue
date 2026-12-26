import { createElement } from 'react';
import { useStore } from 'zustand';

import { readScoped, settingsStore } from '@/lib/settings';

import { RecipeIcon } from '@/features/custom/components/recipe-icon';
import { RefreshIcon } from '@/features/refresh/refresh-icon';
import type { RefreshTarget } from '@/features/refresh/settings';
import { WIDGETS } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

export function WidgetIcon({ item, className }: { item: WidgetItem; className?: string }) {
  const target = useStore(settingsStore, (state) => readScoped(state, 'refresh.target', item.id));

  if (item.type === 'custom') {
    return <RecipeIcon recipe={item.settings?.recipe} className={className} />;
  }

  return item.type === 'refresh' ? (
    <RefreshIcon target={target as RefreshTarget} className={className} />
  ) : (
    createElement(WIDGETS[item.type].icon, { className })
  );
}

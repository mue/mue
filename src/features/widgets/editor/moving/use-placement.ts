import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { columnOf, isSide } from '@/features/widgets/api/items/read';
import { pairOf } from '@/features/widgets/api/pairs';
import { ANCHOR_KEYS } from '@/features/widgets/editor/panel/anchor-keys';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import type { WidgetItem } from '@/features/widgets/settings';

export function usePlacement(item: WidgetItem) {
  const t = useT();
  const nameOf = useWidgetNames();
  const column = columnOf(item);
  const pair = pairOf(useSetting('widgets.items'), item.id);

  const position = item.position ?? pair?.position;

  if (position) {
    return t(`widgets.editor.anchors.${ANCHOR_KEYS[position.anchor]}`);
  }

  return isSide(column)
    ? t(`widgets.editor.columns.${column}`)
    : t('widgets.editor.in_group', { name: nameOf(column) });
}

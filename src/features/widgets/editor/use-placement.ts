import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { columnOf, isSide } from '@/features/widgets/api/items';
import { pairOf } from '@/features/widgets/api/pairs';
import { ANCHOR_KEYS } from '@/features/widgets/editor/anchor-keys';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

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

import { getSetting, setSetting } from '@/lib/settings';

import { positionOf } from '@/features/widgets/api/geometry/anchors';
import { inColumn } from '@/features/widgets/api/items/read';
import { pairOf, splitPair } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize } from '@/features/widgets/editor/measure';

export function leavePair(id: string) {
  const items = getSetting('widgets.items');
  const pair = pairOf(items, id);

  if (!pair?.position) {
    return null;
  }

  const { position } = pair;

  const places = Object.fromEntries(
    inColumn(items, pair.id).map((member) => {
      const rect = measureWidget(member.id);

      return [member.id, rect?.width ? positionOf(rect, screenSize(), position.anchor) : position];
    }),
  );

  setSetting('widgets.items', splitPair(items, pair.id, places));
  return places[id] ?? null;
}

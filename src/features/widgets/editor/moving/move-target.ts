import { settingsStore } from '@/lib/settings';

import { dockRoom } from '@/features/quicklinks/components/dock';
import { type Rect } from '@/features/widgets/api/geometry/anchors';
import { pillLift } from '@/features/widgets/api/geometry/buttons';
import { isShownAsButton } from '@/features/widgets/api/items/read';
import { isPair } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { textTop } from '@/features/widgets/editor/moving/text-top';
import { isButton } from '@/features/widgets/registry/registry';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

const ABOVE = 16;
const INSIDE = 28;
export const HALF_HEIGHT = 11;
const ABOVE_TEXT = 28;
const ABOVE_DOCK = 25;

const PLAIN_TEXT = new Set<WidgetType>([
  'countdown',
  'custom',
  'date',
  'greeting',
  'message',
  'quote',
  'quoteInfo',
  'time',
]);

export type Target = { id: string; rect: Rect; lift: number; button: boolean };

export const isSmallButton = (item: WidgetItem) => {
  return (
    isButton(item.type) ||
    item.type === 'photoArrows' ||
    isShownAsButton(settingsStore.getState(), item)
  );
};

const isPlainText = ({ id, type }: WidgetItem) => {
  return PLAIN_TEXT.has(type) && !widgetElement(id)?.firstElementChild?.matches('.glass');
};

function liftOf(item: WidgetItem, rect: Rect) {
  if (isSmallButton(item)) {
    const popup = document.querySelector<HTMLElement>(
      `[data-widget-popup='${CSS.escape(item.id)}']`,
    );

    return pillLift(rect, screenSize(), popup && (popup.dataset.side === 'top' ? 'top' : 'bottom'));
  }

  const element = widgetElement(item.id);
  const room = item.type === 'quicklinks' ? dockRoom(element) : null;

  if (room !== null) {
    return ABOVE_DOCK + room;
  }

  if (!isPlainText(item)) {
    return HALF_HEIGHT;
  }

  const top = (element && textTop(element)) ?? rect.y;

  return ABOVE_TEXT - (top - rect.y);
}

export function targetAt(shown: WidgetItem[], x: number, y: number): Target | null {
  const near = shown.flatMap((widget) => {
    const { id } = widget;

    if (isPair(shown, widget)) {
      return [];
    }

    const box = measureWidget(id);
    const whole = isPlainText(widget) || isSmallButton(widget);
    const reach = !box ? 0 : whole ? box.height : Math.min(INSIDE, box.height / 2);

    const inside =
      box?.width &&
      x >= box.x &&
      x <= box.x + box.width &&
      y >= box.y - ABOVE &&
      y <= box.y + reach;

    return inside ? [{ widget, rect: box }] : [];
  });

  const [closest] = near.toSorted((a, b) => Math.abs(y - a.rect.y) - Math.abs(y - b.rect.y));

  if (!closest) {
    return null;
  }

  const { widget, rect: box } = closest;

  return { id: widget.id, rect: box, lift: liftOf(widget, box), button: isSmallButton(widget) };
}

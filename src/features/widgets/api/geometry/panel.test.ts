import { describe, expect, it } from 'vitest';

import { type Rect } from '@/features/widgets/api/geometry/anchors';
import { overlaps } from '@/features/widgets/api/geometry/overlap';
import { panelTop, placePanel } from '@/features/widgets/api/geometry/panel';

const box = (x: number, y: number, width = 100, height = 50): Rect => ({ x, y, width, height });

describe('placing the settings card', () => {
  const card = { width: 300, height: 400 };
  const area = box(16, 16, 1168, 868);

  const boxOf = (rect: Rect, height: number, within = area) => {
    const spot = placePanel(rect, card, within);
    const shown = Math.min(height, spot.maxHeight);

    return box(spot.x, panelTop(spot, shown, within), spot.width, shown);
  };

  it('sits right of the widget, or left when there is no room', () => {
    expect(boxOf(box(550, 300), 400)).toEqual(box(666, 300, 300, 400));
    expect(boxOf(box(1000, 300), 400)).toEqual(box(684, 300, 300, 400));
  });

  it('moves up only as far as its own height needs', () => {
    expect(boxOf(box(16, 850), 400)).toMatchObject({ x: 132, y: 484 });
    expect(boxOf(box(16, 850), 200)).toMatchObject({ x: 132, y: 684 });
  });

  it('goes below or above a widget that leaves no room beside it', () => {
    expect(boxOf(box(200, 300, 900), 400)).toMatchObject({ y: 366, x: 500 });
    expect(boxOf(box(200, 700, 900), 400)).toMatchObject({ y: 284 });
  });

  it.each([80, 300, 620])('fits a phone without covering a widget at %i', (y) => {
    const phone = box(16, 16, 358, 768);
    const rect = box(40, y, 310, 120);

    for (const height of [150, 400]) {
      const panel = boxOf(rect, height, phone);

      expect(overlaps(panel, rect)).toBe(false);
      expect(panel.y).toBeGreaterThanOrEqual(16);
      expect(panel.y + panel.height).toBeLessThanOrEqual(784);
    }
  });
});

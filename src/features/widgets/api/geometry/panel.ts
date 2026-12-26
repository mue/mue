import {
  type Rect,
  type Size,
  SCREEN_MARGIN,
  clamp,
  middleX,
} from '@/features/widgets/api/geometry/anchors';

export type PanelSpot = {
  side: 'left' | 'right' | 'above' | 'below';
  x: number;
  edge: number;
  width: number;
  maxHeight: number;
};

const LEAST_PANEL_HEIGHT = 160;

export function placePanel(rect: Rect, size: Size, area: Rect): PanelSpot {
  const width = Math.min(size.width, area.width);
  const right = rect.x + rect.width + SCREEN_MARGIN;
  const left = rect.x - SCREEN_MARGIN - width;
  const bottom = area.y + area.height;

  const beside = { edge: rect.y, width, maxHeight: Math.min(size.height, area.height) };

  if (right + width <= area.x + area.width) {
    return { ...beside, side: 'right', x: Math.round(right) };
  }

  if (left >= area.x) {
    return { ...beside, side: 'left', x: Math.round(left) };
  }

  const below = bottom - (rect.y + rect.height + SCREEN_MARGIN);
  const above = rect.y - SCREEN_MARGIN - area.y;
  const under = below >= Math.min(size.height, above);
  const room = Math.max(under ? below : above, Math.min(LEAST_PANEL_HEIGHT, area.height));

  return {
    side: under ? 'below' : 'above',
    x: Math.round(clamp(middleX(rect) - width / 2, area.x, area.x + area.width - width)),
    edge: under ? bottom - Math.max(below, room) : area.y + Math.max(above, room),
    width,
    maxHeight: Math.round(Math.min(size.height, room)),
  };
}

export function panelTop({ side, edge }: PanelSpot, height: number, area: Rect) {
  if (side === 'below') {
    return Math.round(edge);
  }

  if (side === 'above') {
    return Math.round(edge - height);
  }

  return Math.round(clamp(edge, area.y, Math.max(area.y, area.y + area.height - height)));
}

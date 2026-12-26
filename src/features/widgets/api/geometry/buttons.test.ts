import { describe, expect, it } from 'vitest';

import { type Rect } from '@/features/widgets/api/geometry/anchors';
import {
  besideButtons,
  clearOfEdges,
  pillLift,
  type PinnedButton,
} from '@/features/widgets/api/geometry/buttons';

const screen = { width: 1200, height: 900 };
const box = (x: number, y: number, width = 100, height = 50): Rect => ({ x, y, width, height });

describe('pillLift', () => {
  const rect = (y: number) => box(500, y, 43, 43);

  it('puts the pill above a button when there is room and below it otherwise', () => {
    expect(pillLift(rect(200), screen, null)).toBe(26);
    expect(pillLift(rect(16), screen, null)).toBe(-47);
  });

  it('takes the other side from a popup, or the gap when that does not fit', () => {
    expect(pillLift(rect(200), screen, 'bottom')).toBe(26);
    expect(pillLift(rect(16), screen, 'bottom')).toBe(-47);
    expect(pillLift(rect(500), screen, 'top')).toBe(-47);
    expect(pillLift(rect(screen.height - 59), screen, 'top')).toBe(26);
  });
});

describe('keeping clear of buttons', () => {
  const photo = { anchor: 'bottom-left', x: 16, y: 16 } as const;

  const buttons = [
    { position: { anchor: 'top-right', x: 16, y: 16 }, size: 43.2 },
    { position: { anchor: 'top-right', x: 67, y: 16 }, size: 43.2 },
  ] as const satisfies PinnedButton[];

  it('limits the width when it shares a row with them', () => {
    const style = besideButtons({ anchor: 'top-left', x: 16, y: 16 }, photo, buttons);

    expect(style['--beside']).toContain('100vw - 134px');
    expect(besideButtons({ anchor: 'top-left', x: 16, y: 16 }, photo, [])).toEqual({});
  });

  it.each([
    { anchor: 'top', x: 0, y: 16 },
    { anchor: 'bottom-right', x: 16, y: 16 },
    { anchor: 'top-right', x: 16, y: 80 },
  ] as const)('leaves $anchor at $y alone', (position) => {
    expect(besideButtons(position, photo, buttons)).toEqual({});
  });

  it('leaves room for buttons and photo information on the same edge', () => {
    expect(clearOfEdges({ anchor: 'top-left', x: 16, y: 16 }, photo, buttons)).toEqual({
      top: 'max(16px, var(--control-room))',
      '--room': '75px',
    });

    expect(clearOfEdges({ anchor: 'bottom-right', x: 16, y: 20 }, photo, buttons)).toEqual({
      bottom: 'max(20px, var(--control-room))',
      '--room': '104px',
    });
  });

  it('ignores buttons further from the edge', () => {
    const lower = [{ position: { anchor: 'top-right', x: 16, y: 200 }, size: 43.2 } as const];

    expect(clearOfEdges({ anchor: 'top-left', x: 16, y: 16 }, photo, lower)).toMatchObject({
      '--room': '0px',
    });
  });

  it('ignores widgets pinned to the middle', () => {
    expect(clearOfEdges({ anchor: 'left', x: 16, y: 0 }, photo, buttons)).toEqual({});
  });
});

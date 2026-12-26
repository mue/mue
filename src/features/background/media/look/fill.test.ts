import { describe, expect, it } from 'vitest';

import { formatFill, parseFill } from '@/features/background/media/look/fill';

describe('fill', () => {
  it('reads solid colours, putting transparent ones on black', () => {
    expect(parseFill('rgb(0,0,0)').stops[0]?.colour).toBe('#000000');
    expect(parseFill('rgba(255, 128, 0, 0.5)').stops[0]?.colour).toBe('#804000');
    expect(parseFill('#Fa0').stops[0]?.colour).toBe('#ffaa00');
    expect(parseFill('').stops[0]?.colour).toBe('#000000');
  });

  it('keeps the angle and positions of gradients saved by the old picker', () => {
    const fill = parseFill('linear-gradient(45deg, RGBA(255,0,0,1) 10%, rgba(0,0,255,1) 80%)');

    expect(fill).toEqual({
      type: 'linear',
      angle: 45,
      stops: [
        { colour: '#ff0000', at: 10 },
        { colour: '#0000ff', at: 80 },
      ],
    });

    expect(formatFill(fill)).toBe('linear-gradient(45deg, #ff0000 10%, #0000ff 80%)');
  });

  it('spaces colours without a position evenly', () => {
    expect(parseFill('radial-gradient(circle, #ff0000, #00ff00, #0000ff)')).toMatchObject({
      type: 'radial',
      stops: [{ at: 0 }, { at: 50 }, { at: 100 }],
    });
  });
});

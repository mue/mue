import { describe, expect, it } from 'vitest';

import { isPattern, textureStyle } from './texture';

describe('textureStyle', () => {
  it('spreads a pattern out with its size', () => {
    expect(textureStyle('grid', 20)?.backgroundSize).toBe('32px 32px');
    expect(textureStyle('grid', 20, 50)?.backgroundSize).toBe('16px 16px');
    expect(textureStyle('dots', 20, 300)?.backgroundSize).toBe('54px 54px');
  });

  it('keeps the tiles on whole pixels', () => {
    for (let size = 50; size <= 300; size += 1) {
      for (const texture of ['dots', 'grid', 'lines', 'grain']) {
        expect(textureStyle(texture, 20, size)?.backgroundSize).toMatch(/^\d+px \d+px$/);
      }
    }
  });

  it('leaves dark edges alone', () => {
    expect(isPattern('vignette')).toBe(false);
    expect(textureStyle('vignette', 20, 300)).toEqual(textureStyle('vignette', 20));
  });

  it('draws nothing for none or a texture it does not know', () => {
    expect(textureStyle('none', 20)).toBeNull();
    expect(textureStyle('toString', 20)).toBeNull();
  });
});

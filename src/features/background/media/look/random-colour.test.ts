import { describe, expect, it } from 'vitest';

import { randomColourStyleBuilder } from '@/features/background/media/look/random-colour';

describe('randomColourStyleBuilder', () => {
  it('builds a solid colour or a gradient', () => {
    expect(randomColourStyleBuilder('random_colour').style).toMatch(/^background:#[0-9a-f]{6};$/);

    expect(randomColourStyleBuilder('random_gradient').style).toMatch(
      /^background:linear-gradient\(to [a-z ]+, #[0-9a-f]{6}, #[0-9a-f]{6}\);$/,
    );
  });
});

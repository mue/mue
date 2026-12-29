import { beforeEach, describe, expect, it } from 'vitest';

import { recallBlurs, saveHint } from '@/features/background/api/first-paint/first-paint';
import { generateBlurHashDataUrl } from '@/features/background/media/files/blur-hash';

beforeEach(() => {
  localStorage.clear();
});

describe('recallBlurs', () => {
  it('reuses the pictures the last tab saved', () => {
    saveHint({
      until: 0,
      filter: 'none',
      now: { image: 'data:now', hash: 'first' },
      then: { image: 'data:then', hash: 'second' },
      fonts: [],
    });
    recallBlurs();

    expect(generateBlurHashDataUrl('first')).toBe('data:now');
    expect(generateBlurHashDataUrl('second')).toBe('data:then');
  });
});

import { describe, expect, it } from 'vitest';

import { sumOf } from '@/features/search/sum';

describe('sumOf', () => {
  it.each([
    ['2 + 2', 4],
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['0.1 + 0.2', 0.3],
    ['2^3^2', 512],
    ['-2^2', -4],
    ['20% * 50', 10],
    ['6 ÷ 2 × 3 =', 9],
    ['3 - -2', 5],
  ])('works out %s', (text, answer) => {
    expect(sumOf(text)).toBe(answer);
  });

  it.each(['', '42', 'weather', '2 +', '1/0', '(2+3', '2 3 + 1', 'alert(1)', '555-', '()+1'])(
    'leaves %j as a search',
    (text) => {
      expect(sumOf(text)).toBeNull();
    },
  );

  it('ignores very long text', () => {
    expect(sumOf(`${'('.repeat(5000)}1+1`)).toBeNull();
  });
});

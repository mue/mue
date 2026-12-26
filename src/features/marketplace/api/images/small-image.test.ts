import { expect, it } from 'vitest';

import { smallImage } from '@/features/marketplace/api/images/small-image';

it('asks for a small picture where that is possible', () => {
  expect(smallImage('https://images.unsplash.com/photo-1?q=90&w=4000', 192)).toBe(
    'https://images.unsplash.com/photo-1?q=75&w=192&auto=format',
  );

  expect(smallImage('https://cdn.muetab.com/img/fhd/a.webp', 192)).toBe(
    'https://cdn.muetab.com/img/hd/a.webp',
  );

  expect(smallImage('https://example.com/a.png?w=1', 192)).toBe('https://example.com/a.png?w=1');
  expect(smallImage('cat', 192)).toBe('cat');
});

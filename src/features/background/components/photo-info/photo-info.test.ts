import { describe, expect, it } from 'vitest';

import { linkTo } from '@/features/background/components/photo-info/photo-info';

describe('the link to a photo', () => {
  it('is its page on mue.photos when it comes from the Mue CDN', () => {
    const url = 'https://cdn.muetab.com/img/fhd/e3ca5e13e4cd.webp?v=1774290376';

    expect(linkTo({ url })).toBe('https://mue.photos/p/e3ca5e13e4cd');
  });

  it('is the page its source gives, or else the photo itself', () => {
    const url = 'https://images.unsplash.com/photo-1';

    expect(linkTo({ url, photoURL: 'https://unsplash.com/photos/1' })).toBe(
      'https://unsplash.com/photos/1',
    );
    expect(linkTo({ url })).toBe(url);
  });
});

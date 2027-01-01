import { describe, expect, it } from 'vitest';

import { photoDetail } from '@/features/background/api/shown/photo-detail';

const url = 'https://example.com/photo.jpg';

describe('what is recorded about a photo', () => {
  it('keeps who took it and where', () => {
    expect(photoDetail({ url, credit: 'Ada', location: { name: 'Leeds' } })).toMatchObject({
      url,
      credit: 'Ada',
      location: 'Leeds',
    });
  });

  it('keeps nothing about private, offline or own photos', () => {
    expect(photoDetail({ url, private: true })).toBeUndefined();
    expect(photoDetail({ url, offline: true })).toBeUndefined();
    expect(photoDetail({ url: 'data:image/png;base64,AA==' })).toBeUndefined();
    expect(photoDetail({ hidden: true })).toBeUndefined();
  });
});

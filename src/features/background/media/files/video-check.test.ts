import { describe, expect, it } from 'vitest';

import videoCheck from '@/features/background/media/files/video-check';

describe('videoCheck', () => {
  it('recognises video urls and mime types', () => {
    for (const value of [
      'data:video/mp4;base64,x',
      'video/webm',
      'a.mp4',
      'a.mp4?cid=1',
      'b.webm',
      'c.ogg',
    ]) {
      expect(videoCheck(value)).toBe(true);
    }

    for (const value of ['a.jpg', 'a.jpg?b=c.mp4', 'image/png', '', null, undefined]) {
      expect(videoCheck(value)).toBe(false);
    }
  });
});

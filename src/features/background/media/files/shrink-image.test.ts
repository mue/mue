import { afterEach, expect, it, vi } from 'vitest';

import { shrinkImage } from '@/features/background/media/files/shrink-image';

const pictureOf = (type: string, megabytes = 3) => {
  return new Blob([new Uint8Array(megabytes * 1024 * 1024)], { type });
};

const bitmap = vi.fn(() => Promise.reject(new Error('drawn')));

const decodeAs = (animated: boolean) => {
  vi.stubGlobal(
    'ImageDecoder',
    class {
      static isTypeSupported = () => Promise.resolve(true);

      tracks = { ready: Promise.resolve(), selectedTrack: { animated } };
      close = () => {};
    },
  );
};

vi.stubGlobal('createImageBitmap', bitmap);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal('createImageBitmap', bitmap);
  bitmap.mockClear();
});

it('leaves small photos and animations untouched', async () => {
  const small = pictureOf('image/jpeg', 1);
  const animation = pictureOf('image/webp');

  decodeAs(true);
  expect(await shrinkImage(small)).toBe(small);
  expect(await shrinkImage(animation)).toBe(animation);
  expect(bitmap).not.toHaveBeenCalled();
});

it('draws large photos again', async () => {
  decodeAs(false);
  await expect(shrinkImage(pictureOf('image/png'))).rejects.toThrow('drawn');
});

it('leaves what could be animated alone when the browser cannot tell', async () => {
  const picture = pictureOf('image/png');

  expect(await shrinkImage(picture)).toBe(picture);
  await expect(shrinkImage(pictureOf('image/jpeg'))).rejects.toThrow('drawn');
});

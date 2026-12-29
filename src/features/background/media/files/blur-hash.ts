import { decode } from 'blurhash';

import { canvasOf } from '@/utils/files/canvas';

const SIZE = 32;
const KEPT = 24;

const made = new Map<string, string>();

export function rememberBlurHash(blurHash: string, url: string) {
  made.delete(blurHash);
  made.set(blurHash, url);

  if (made.size > KEPT) {
    made.delete(made.keys().next().value!);
  }
}

export function generateBlurHashDataUrl(blurHash: string) {
  const known = made.get(blurHash);

  if (known) {
    return known;
  }

  try {
    const { canvas, context } = canvasOf({ width: SIZE, height: SIZE });
    const imageData = context.createImageData(SIZE, SIZE);

    imageData.data.set(decode(blurHash, SIZE, SIZE));
    context.putImageData(imageData, 0, 0);

    const url = canvas.toDataURL();

    rememberBlurHash(blurHash, url);

    return url;
  } catch (error) {
    console.error('Failed to generate blur hash:', error);
    return null;
  }
}

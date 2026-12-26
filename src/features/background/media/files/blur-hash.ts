import { decode } from 'blurhash';

import { canvasOf } from '@/utils/files/canvas';

const SIZE = 32;

export function generateBlurHashDataUrl(blurHash: string) {
  try {
    const { canvas, context } = canvasOf({ width: SIZE, height: SIZE });
    const imageData = context.createImageData(SIZE, SIZE);

    imageData.data.set(decode(blurHash, SIZE, SIZE));
    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL();
  } catch (error) {
    console.error('Failed to generate blur hash:', error);
    return null;
  }
}

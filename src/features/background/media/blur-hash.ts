import { decode } from 'blurhash';

const SIZE = 32;

export function generateBlurHashDataUrl(blurHash: string) {
  try {
    const canvas = document.createElement('canvas');

    canvas.width = SIZE;
    canvas.height = SIZE;

    const context = canvas.getContext('2d')!;
    const imageData = context.createImageData(SIZE, SIZE);

    imageData.data.set(decode(blurHash, SIZE, SIZE));
    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL();
  } catch (error) {
    console.error('Failed to generate blur hash:', error);
    return null;
  }
}

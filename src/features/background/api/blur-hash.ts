import { decodeBlurHash } from 'fast-blurhash';

export function generateBlurHashDataUrl(blurHash: string, width = 32, height = 32) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    const imageData = context.createImageData(width, height);
    imageData.data.set(decodeBlurHash(blurHash, width, height));
    context.putImageData(imageData, 0, 0);
    return canvas.toDataURL();
  } catch (error) {
    console.error('Failed to generate blur hash:', error);
    return null;
  }
}

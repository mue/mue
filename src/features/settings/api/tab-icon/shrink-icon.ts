import { canvasOf } from '@/utils/files/canvas';
import { loadImage, withAddress } from '@/utils/files/load-image';

const SIZES = [64, 48, 32];
const LONGEST = 7000;

export function shrinkIcon(file: Blob) {
  return withAddress(file, async (address) => {
    const image = await loadImage(address);

    const width = image.naturalWidth || 1;
    const height = image.naturalHeight || 1;

    const icons = SIZES.map((size) => {
      const { canvas, context } = canvasOf({ width: size, height: size });
      const scale = size / Math.max(width, height);

      context.drawImage(
        image,
        (size - width * scale) / 2,
        (size - height * scale) / 2,
        width * scale,
        height * scale,
      );

      return canvas.toDataURL('image/png');
    });

    return icons.find((icon) => icon.length <= LONGEST) ?? icons.at(-1)!;
  });
}

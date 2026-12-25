const SIZES = [64, 48, 32];
const LONGEST = 7000;

export async function shrinkIcon(file: Blob) {
  const address = URL.createObjectURL(file);

  try {
    const image = new Image();

    image.src = address;
    await image.decode();

    const width = image.naturalWidth || 1;
    const height = image.naturalHeight || 1;

    const icons = SIZES.map((size) => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      const scale = size / Math.max(width, height);

      canvas.width = size;
      canvas.height = size;
      context.imageSmoothingQuality = 'high';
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
  } finally {
    URL.revokeObjectURL(address);
  }
}

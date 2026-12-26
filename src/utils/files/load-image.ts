export async function withAddress<T>(source: string | Blob, read: (address: string) => Promise<T>) {
  if (typeof source === 'string') {
    return read(source);
  }

  const address = URL.createObjectURL(source);

  try {
    return await read(address);
  } finally {
    URL.revokeObjectURL(address);
  }
}

export function loadImage(address: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image'));
    image.src = address;
  });
}

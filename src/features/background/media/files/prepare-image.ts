import { takeFirstPhoto } from '@/features/background/api/first-paint/first-paint';

function decodeImage(url: string) {
  return new Promise<void>((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      image
        .decode()
        .catch(() => {})
        .then(resolve);
    };

    image.onerror = () => reject(new Error('Failed to load image'));
    image.src = url;
  });
}

export async function prepareImage(url: string, signal: AbortSignal) {
  try {
    if (!(await takeFirstPhoto(url))) {
      signal.throwIfAborted();
      await decodeImage(url);
    }

    signal.throwIfAborted();
  } catch (error) {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }

    throw error;
  }

  return url;
}

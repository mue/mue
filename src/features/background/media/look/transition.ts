import { isProxied } from '@/features/marketplace/api/images/image-proxy';

export type PhotoInfo = {
  hidden?: boolean;
  offline?: boolean;
  credit?: string;
  colour?: string;
  blur_hash?: string | null;
  pun?: string;
  private?: boolean;
  [key: string]: unknown;
};

async function blobUrl(url: string, signal: AbortSignal) {
  try {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', signal });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return URL.createObjectURL(await response.blob());
  } catch {
    return null;
  }
}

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
  const local = url.startsWith('blob:') ? url : null;
  const blob = local ?? (isProxied(url) ? null : await blobUrl(url, signal));

  try {
    signal.throwIfAborted();
    await decodeImage(blob ?? url);
    signal.throwIfAborted();
  } catch (error) {
    if (blob) {
      URL.revokeObjectURL(blob);
    }

    throw error;
  }

  return blob ?? url;
}

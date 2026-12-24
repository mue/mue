import { compressAccurately } from 'image-conversion';

import { readDataUrl } from '@/utils/read-data-url';

import type { CustomBackground as Background } from '@/features/background/api/custom-background-db';
import {
  extractVideoThumbnail,
  generateBlurHash,
  getDataUrlSize,
  getFileName,
  getImageDimensions,
} from '@/features/background/media/image-metadata';
import videoCheck from '@/features/background/media/video-check';

type Upload = { dataUrl: string; metadata: Omit<Background, 'url' | 'uploadDate'> };

export const sizeOf = (list: Background[]) => {
  return list.reduce(
    (total, bg) => (bg.url?.startsWith('data:') ? total + getDataUrlSize(bg.url) : total),
    0,
  );
};

export async function prepareUpload(
  file: File,
  folder: string,
  backgrounds: Background[],
  quota: number,
): Promise<Upload> {
  const stored = sizeOf(backgrounds);
  const name = getFileName(file, backgrounds.length);

  if (stored / quota > 0.9) {
    await navigator.storage?.persist?.().catch(() => false);
  }

  if (videoCheck(file.type)) {
    if (stored + file.size > quota) {
      throw new Error('no_storage');
    }

    const dataUrl = await readDataUrl(file);
    const { thumbnail, dimensions } = await extractVideoThumbnail(dataUrl).catch(() => ({
      thumbnail: null,
      dimensions: null,
    }));

    return {
      dataUrl,
      metadata: { name, dimensions, fileSize: file.size, folder, blurHash: null, thumbnail },
    };
  }

  const compressed = await compressAccurately(file, { size: 450, accuracy: 0.9 });

  if (stored + compressed.size > quota) {
    throw new Error('no_storage');
  }

  const dataUrl = await readDataUrl(compressed);
  const [dimensions, blurHash] = await Promise.all([
    getImageDimensions(dataUrl),
    generateBlurHash(dataUrl).catch(() => null),
  ]);

  return {
    dataUrl,
    metadata: { name, dimensions, fileSize: getDataUrlSize(dataUrl), folder, blurHash },
  };
}

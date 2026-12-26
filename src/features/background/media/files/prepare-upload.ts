import type { CustomBackground as Background } from '@/features/background/api/own-photos/custom-background-db';
import {
  describeImage,
  describeVideo,
  getFileName,
} from '@/features/background/media/files/image-metadata';
import { shrinkImage } from '@/features/background/media/files/shrink-image';
import videoCheck from '@/features/background/media/files/video-check';

export const sizeOf = (list: Background[]) => {
  return list.reduce((total, { file }) => total + (file?.size ?? 0), 0);
};

export async function prepareUpload(
  upload: File,
  folder: string,
  backgrounds: Background[],
  quota: number,
): Promise<Background> {
  const stored = sizeOf(backgrounds);
  const name = getFileName(upload, backgrounds.length);

  if (stored / quota > 0.9) {
    await navigator.storage?.persist?.().catch(() => false);
  }

  const video = videoCheck(upload.type);
  const file = video ? upload : await shrinkImage(upload);

  if (stored + file.size > quota) {
    throw new Error('no_storage');
  }

  const description = await (video ? describeVideo(file) : describeImage(file));

  return {
    file: file.slice(0, file.size, file.type),
    fileSize: file.size,
    name,
    folder,
    uploadDate: Date.now(),
    ...description,
  };
}

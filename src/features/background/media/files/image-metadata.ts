import { encode } from 'blurhash';

import type { Dimensions } from '@/features/background/api/own-photos/custom-background-db';

const THUMBNAIL_WIDTH = 480;
const BLUR_SIZE = 64;

export type Description = {
  dimensions: Dimensions | null;
  blurHash: string | null;
  thumbnail: Blob | null;
};

const UNKNOWN: Description = { dimensions: null, blurHash: null, thumbnail: null };

type Drawable = HTMLImageElement | HTMLVideoElement;

function draw(source: Drawable, { width, height }: Dimensions, longest: number) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, longest / Math.max(width, height));

  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext('2d')!;

  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

function blurHashOf(source: Drawable, dimensions: Dimensions) {
  const { canvas, context } = draw(source, dimensions, BLUR_SIZE);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);

  return encode(data, width, height, 4, 3);
}

function thumbnailOf(source: Drawable, dimensions: Dimensions) {
  const { canvas } = draw(source, dimensions, THUMBNAIL_WIDTH);

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
}

async function withAddress<T>(source: string | Blob, read: (address: string) => Promise<T>) {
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

function loadImage(address: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image'));
    image.src = address;
  });
}

export function describeImage(source: string | Blob): Promise<Description> {
  return withAddress(source, async (address) => {
    const image = await loadImage(address);

    const dimensions = {
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
    };

    try {
      return {
        dimensions,
        blurHash: blurHashOf(image, dimensions),
        thumbnail: await thumbnailOf(image, dimensions),
      };
    } catch {
      return { ...UNKNOWN, dimensions };
    }
  });
}

function loadFrame(address: string) {
  return new Promise<HTMLVideoElement>((resolve, reject) => {
    const video = document.createElement('video');

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      video.currentTime = 0.1;
    };

    video.onseeked = () => resolve(video);
    video.onerror = () => reject(new Error('Failed to load video'));
    video.src = address;
  });
}

export async function describeVideo(source: Blob): Promise<Description> {
  try {
    return await withAddress(source, async (address) => {
      const video = await loadFrame(address);
      const dimensions = { width: video.videoWidth, height: video.videoHeight };

      return { dimensions, blurHash: null, thumbnail: await thumbnailOf(video, dimensions) };
    });
  } catch {
    return UNKNOWN;
  }
}

export function getFileName(file: File | null | undefined, index: number) {
  return file?.name || `Image ${index + 1}`;
}

export function formatBytes(bytes: number | null | undefined) {
  if (bytes === 0) {
    return '0 Bytes';
  }

  if (!bytes) {
    return 'Unknown';
  }

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${Math.round((bytes / Math.pow(k, i)) * 10) / 10} ${sizes[i]}`;
}

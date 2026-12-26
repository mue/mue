import { encode } from 'blurhash';

import { drawWithin, saveCanvas } from '@/utils/files/canvas';
import { loadImage, withAddress } from '@/utils/files/load-image';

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

function blurHashOf(source: Drawable, dimensions: Dimensions) {
  const { canvas, context } = drawWithin(source, dimensions, BLUR_SIZE);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);

  return encode(data, width, height, 4, 3);
}

function thumbnailOf(source: Drawable, dimensions: Dimensions) {
  const { canvas } = drawWithin(source, dimensions, THUMBNAIL_WIDTH);

  return saveCanvas(canvas, 'image/webp', 0.8);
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

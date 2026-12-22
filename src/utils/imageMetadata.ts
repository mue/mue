import { encode } from 'blurhash';
import type { Dimensions } from './customBackgroundDB';

type Source = string | File;

function loadImage(source: Source, error: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
      if (typeof source !== 'string') URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error(error));
    img.src = typeof source === 'string' ? source : URL.createObjectURL(source);
  });
}

export async function getImageDimensions(source: Source): Promise<Dimensions> {
  const img = await loadImage(source, 'Failed to load image');
  return { width: img.width, height: img.height };
}

export async function generateBlurHash(source: Source, componentX = 4, componentY = 3) {
  const img = await loadImage(source, 'Failed to load image for blur hash');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;

  const maxSize = 64;
  const scale = Math.min(maxSize / img.width, maxSize / img.height);
  canvas.width = Math.floor(img.width * scale);
  canvas.height = Math.floor(img.height * scale);

  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return encode(data, width, height, componentX, componentY);
}

export function getDataUrlSize(dataUrl: string) {
  const base64 = dataUrl.split(',')[1];
  if (!base64) return 0;
  const padding = (base64.match(/=/g) || []).length;
  return Math.floor((base64.length * 3) / 4 - padding);
}

export function getFileName(file: File | null | undefined, index: number) {
  return file?.name || `Image ${index + 1}`;
}

export function calculateStorageSize() {
  return 0;
}

export function calculateTotalStorageSize() {
  const settings: Record<string, string | null> = {};
  for (const key of Object.keys(localStorage)) settings[key] = localStorage.getItem(key);
  return new TextEncoder().encode(JSON.stringify(settings)).length;
}

export function formatBytes(bytes: number | null | undefined) {
  if (bytes === 0) return '0 Bytes';
  if (!bytes) return 'Unknown';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 10) / 10} ${sizes[i]}`;
}

export function extractVideoThumbnail(videoDataUrl: string, maxWidth = 320) {
  return new Promise<{ thumbnail: string; dimensions: Dimensions }>((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      video.currentTime = 0.1;
    };

    video.onseeked = () => {
      try {
        const scale = maxWidth / video.videoWidth;
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(video.videoWidth * scale);
        canvas.height = Math.floor(video.videoHeight * scale);
        canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

        resolve({
          thumbnail: canvas.toDataURL('image/jpeg', 0.8),
          dimensions: { width: video.videoWidth, height: video.videoHeight },
        });
      } catch (error) {
        reject(new Error('Failed to extract video thumbnail: ' + (error as Error).message));
      }
    };

    video.onerror = () => reject(new Error('Failed to load video'));
    video.src = videoDataUrl;
  });
}

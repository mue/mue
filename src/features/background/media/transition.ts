import { generateBlurHashDataUrl } from '@/features/background/media/blur-hash';

const TRANSITION = 1200;

export type PhotoInfo = {
  hidden?: boolean;
  offline?: boolean;
  credit?: string;
  colour?: string;
  blur_hash?: string | null;
  pun?: string;
  [key: string]: unknown;
};

async function blobUrl(url: string) {
  try {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return URL.createObjectURL(await response.blob());
  } catch {
    return null;
  }
}

const reflow = (element: HTMLElement) => void element.offsetHeight;

export async function showImage(
  element: HTMLElement,
  overlay: HTMLElement,
  url: string,
  info: PhotoInfo | undefined,
  animate: boolean,
  isCurrent: () => boolean,
) {
  if (!animate) {
    element.style.background = `url(${url})`;
    return null;
  }

  if (info?.colour) {
    element.style.backgroundColor = info.colour;
  }

  if (info?.blur_hash) {
    const placeholder = generateBlurHashDataUrl(info.blur_hash, 64, 64);

    if (placeholder) {
      element.style.backgroundImage = `url(${placeholder})`;
    }
  }

  const blob = await blobUrl(url);
  const finalUrl = blob || url;

  await new Promise((resolve) => {
    const image = new Image();

    image.onload = resolve;
    image.onerror = resolve;
    image.src = finalUrl;
  });

  if (!isCurrent()) {
    return blob;
  }

  overlay.style.transition = 'none';
  overlay.style.opacity = '0';
  overlay.style.backgroundImage = '';
  reflow(overlay);
  overlay.style.backgroundImage = `url(${finalUrl})`;
  reflow(overlay);
  overlay.style.transition = `opacity ${TRANSITION / 1000}s ease-in-out`;
  reflow(overlay);
  overlay.style.opacity = '1';

  setTimeout(() => {
    element.style.backgroundImage = `url(${finalUrl})`;
    overlay.style.opacity = '0';
    overlay.style.backgroundImage = '';
  }, TRANSITION + 100);

  return blob;
}

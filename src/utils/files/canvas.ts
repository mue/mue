export type Size = { width: number; height: number };

export function canvasOf({ width, height }: Size) {
  const canvas = document.createElement('canvas');

  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  const context = canvas.getContext('2d')!;

  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

export function fitWithin({ width, height }: Size, longest: number): Size {
  const scale = Math.min(1, longest / Math.max(width, height));

  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function drawWithin(source: CanvasImageSource, size: Size, longest: number) {
  const { canvas, context } = canvasOf(fitWithin(size, longest));

  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

export const saveCanvas = (canvas: HTMLCanvasElement, type: string, quality: number) => {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
};

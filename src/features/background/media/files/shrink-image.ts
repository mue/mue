export const SHARP_SIDE = 3840;
export const LARGEST_BYTES = 2 * 1024 * 1024;

const START_BYTES = 256 * 1024;
const QUALITIES = [0.92, 0.88, 0.84, 0.8, 0.75];
const OPAQUE = 250;

const ANIMATES = 0b10;

export async function isAnimated(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, START_BYTES).arrayBuffer());
  const text = new TextDecoder('latin1').decode(bytes);

  if (text.startsWith('GIF8')) {
    return true;
  }

  if (text.startsWith('RIFF') && text.slice(8, 16) === 'WEBPVP8X') {
    return (bytes[20]! & ANIMATES) !== 0;
  }

  if (text.slice(4, 8) === 'ftyp') {
    const length = new DataView(bytes.buffer).getUint32(0);

    return text.slice(8, length).includes('avis');
  }

  const frames = text.indexOf('acTL');
  const picture = text.indexOf('IDAT');

  return text.slice(1, 4) === 'PNG' && frames !== -1 && (picture === -1 || frames < picture);
}

export function sharpSize(width: number, height: number) {
  const scale = Math.min(1, SHARP_SIDE / Math.max(width, height));

  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function isSeeThrough(context: CanvasRenderingContext2D, width: number, height: number) {
  const { data } = context.getImageData(0, 0, width, height);

  for (let index = 3; index < data.length; index += 4) {
    if (data[index]! < OPAQUE) {
      return true;
    }
  }

  return false;
}

const save = (canvas: HTMLCanvasElement, type: string, quality: number) => {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
};

async function smallEnough(canvas: HTMLCanvasElement, type: string) {
  let smallest: Blob | null = null;

  for (const quality of QUALITIES) {
    const saved = await save(canvas, type, quality);

    if (saved && (!smallest || saved.size < smallest.size)) {
      smallest = saved;
    }

    if (!saved || saved.type !== type || saved.size <= LARGEST_BYTES) {
      break;
    }
  }

  return smallest;
}

export async function shrinkImage(file: Blob): Promise<Blob> {
  if (file.size <= LARGEST_BYTES || file.type.includes('svg') || (await isAnimated(file))) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const { width, height } = sharpSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d')!;

  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const seeThrough = file.type !== 'image/jpeg' && isSeeThrough(context, width, height);
  const saved = await smallEnough(canvas, seeThrough ? 'image/webp' : 'image/jpeg');

  return saved && saved.size < file.size ? saved : file;
}

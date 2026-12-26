import { drawWithin, saveCanvas } from '@/utils/files/canvas';

const LONGEST_SIDE = 3840;
const LARGEST_BYTES = 2 * 1024 * 1024;

const QUALITIES = [0.92, 0.88, 0.84, 0.8, 0.75];
const OPAQUE = 250;

const canDecode = async (type: string) => {
  return type !== '' && 'ImageDecoder' in window && (await ImageDecoder.isTypeSupported(type));
};

async function mayBeAnimated(file: Blob) {
  if (file.type === 'image/jpeg') {
    return false;
  }

  if (!(await canDecode(file.type))) {
    return true;
  }

  const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });

  try {
    await decoder.tracks.ready;
    return decoder.tracks.selectedTrack?.animated ?? true;
  } finally {
    decoder.close();
  }
}

function isSeeThrough(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const { data } = context.getImageData(0, 0, width, height);

  for (let index = 3; index < data.length; index += 4) {
    if (data[index]! < OPAQUE) {
      return true;
    }
  }

  return false;
}

async function smallEnough(canvas: HTMLCanvasElement, type: string) {
  let smallest: Blob | null = null;

  for (const quality of QUALITIES) {
    const saved = await saveCanvas(canvas, type, quality);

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
  if (file.size <= LARGEST_BYTES || (await mayBeAnimated(file))) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const { canvas, context } = drawWithin(bitmap, bitmap, LONGEST_SIDE);

  bitmap.close();

  const seeThrough = file.type !== 'image/jpeg' && isSeeThrough(context);
  const saved = await smallEnough(canvas, seeThrough ? 'image/webp' : 'image/jpeg');

  return saved && saved.size < file.size ? saved : file;
}

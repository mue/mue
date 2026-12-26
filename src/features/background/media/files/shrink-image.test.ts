import { describe, expect, it } from 'vitest';

import { isAnimated, sharpSize, shrinkImage } from '@/features/background/media/files/shrink-image';

const fileOf = (text: string) => new Blob([Buffer.from(text, 'latin1')]);

const webp = (flags: string) => fileOf(`RIFF\0\0\0\0WEBPVP8X\x0a\0\0\0${flags}\0\0\0`);
const avif = (brands: string) => fileOf(`\0\0\0\x18ftyp${brands}\0\0\0\0rest avis`);

describe('animated pictures', () => {
  it('are recognised by what is in the file', async () => {
    expect(await isAnimated(fileOf('GIF89a'))).toBe(true);
    expect(await isAnimated(webp('\x12'))).toBe(true);
    expect(await isAnimated(avif('avis\0\0\0\0mif1'))).toBe(true);
    expect(await isAnimated(avif('avif\0\0\0\0avis'))).toBe(true);
    expect(await isAnimated(fileOf('\x89PNG\r\n..acTL..IDAT'))).toBe(true);
  });

  it('are not mistaken for still ones', async () => {
    expect(await isAnimated(webp('\x10'))).toBe(false);
    expect(await isAnimated(fileOf('RIFF\0\0\0\0WEBPVP8 '))).toBe(false);
    expect(await isAnimated(avif('avif\0\0\0\0mif1'))).toBe(false);
    expect(await isAnimated(fileOf('\x89PNG\r\n..IDAT..acTL'))).toBe(false);
    expect(await isAnimated(fileOf('\xff\xd8\xff\xe0 JFIF'))).toBe(false);
  });
});

it('fits photos in a 4K screen without enlarging or stretching them', () => {
  expect(sharpSize(7680, 4320)).toEqual({ width: 3840, height: 2160 });
  expect(sharpSize(4000, 8000)).toEqual({ width: 1920, height: 3840 });
  expect(sharpSize(1920, 1080)).toEqual({ width: 1920, height: 1080 });
});

it('leaves small photos and large animations untouched', async () => {
  const small = new Blob([new Uint8Array(1024 * 1024)], { type: 'image/jpeg' });
  const large = new Blob(['GIF89a', new Uint8Array(3 * 1024 * 1024)], { type: 'image/gif' });

  expect(await shrinkImage(small)).toBe(small);
  expect(await shrinkImage(large)).toBe(large);
});

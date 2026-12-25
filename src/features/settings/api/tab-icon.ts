import christmas from '@/assets/tab-icons/christmas.png?no-inline';
import classic from '@/assets/tab-icons/classic.png?no-inline';
import dark from '@/assets/tab-icons/dark.png?no-inline';
import halloween from '@/assets/tab-icons/halloween.png?no-inline';
import light from '@/assets/tab-icons/light.png?no-inline';
import original from '@/assets/tab-icons/original.png?no-inline';
import rainbow from '@/assets/tab-icons/rainbow.png?no-inline';
import winter from '@/assets/tab-icons/winter.png?no-inline';

export const TAB_ICONS = {
  classic,
  original,
  light,
  dark,
  rainbow,
  halloween,
  christmas,
  winter,
};

export type TabIconStyle = 'mue' | keyof typeof TAB_ICONS | 'custom';

const IMAGE =
  /^data:image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[\w+/]+=*$/;
const LONGEST_TEXT = 16;
const SIZE = 64;
const FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const INK = '#8a8a8a';

export const isIconImage = (value: string) => IMAGE.test(value);

export function cleanIconText(value: string) {
  const text = value.trim();

  return text.length <= LONGEST_TEXT && !text.startsWith('data:') ? text : '';
}

function drawText(text: string) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    return '';
  }

  canvas.width = SIZE;
  canvas.height = SIZE;
  context.font = `600 ${SIZE * 0.86}px ${FONT}`;

  const { width } = context.measureText(text);

  context.fillStyle = INK;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.translate(SIZE / 2, SIZE / 2);
  context.scale(Math.min(1, SIZE / width), Math.min(1, SIZE / width));
  context.fillText(text, 0, SIZE * 0.06);

  return canvas.toDataURL('image/png');
}

export function tabIconAddress(value: string) {
  if (isIconImage(value)) {
    return value;
  }

  const text = cleanIconText(value);

  return text && drawText(text);
}

let standard: string | undefined;
let applied = '';

export function applyTabIcon(style: TabIconStyle, custom: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  const chosen = `${style}:${custom}`;

  if (!link || chosen === applied) {
    return;
  }

  const address =
    style === 'custom' ? tabIconAddress(custom) : new Map(Object.entries(TAB_ICONS)).get(style);

  standard ??= link.href;
  applied = chosen;
  link.removeAttribute('type');
  link.href = address || standard;
}

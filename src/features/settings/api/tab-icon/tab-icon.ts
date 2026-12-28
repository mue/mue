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

export type TabIconStyle = 'mue' | keyof typeof TAB_ICONS | 'none' | 'custom';

const BLANK =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22/%3E';

const IMAGE =
  /^data:image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[\w+/]+=*$/;
const LONGEST_TEXT = 16;
const FONT = "sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'";
const SIDE = 64;
const LARGEST = 52;

const STYLE = 'text{fill:#666}@media(prefers-color-scheme:dark){text{fill:#ccc}}';

export const isIconImage = (value: string) => IMAGE.test(value);

export function cleanIconText(value: string) {
  const text = value.trim();

  return text.length <= LONGEST_TEXT && !text.startsWith('data:') ? text : '';
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

function widthOf(letter: string) {
  if (/^[\p{Lu}mw]$/u.test(letter)) {
    return 0.95;
  }

  return /^[\p{Ll}\p{N}\p{P}\s]/u.test(letter) ? 0.62 : 1.2;
}

function drawText(text: string) {
  const letters = [...new Intl.Segmenter().segment(text)];
  const width = letters.reduce((total, { segment }) => total + widthOf(segment), 0);
  const size = Math.min(LARGEST, SIDE / width);
  const escaped = text.toWellFormed().replace(/[&<>]/g, (character) => ENTITIES[character]!);

  const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}"><style>${STYLE}</style><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${size}">${escaped}</text></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(picture)}`;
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
    style === 'custom'
      ? tabIconAddress(custom)
      : style === 'none'
        ? BLANK
        : new Map(Object.entries(TAB_ICONS)).get(style);

  standard ??= link.href;
  applied = chosen;
  link.removeAttribute('type');
  link.href = address || standard;
}

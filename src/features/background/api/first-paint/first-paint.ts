export type Look = { image?: string; paint?: string; url?: string };

export type HintedFont = { family: string; href: string };

export type Hint = {
  until: number;
  filter: string;
  now: Look;
  then: Look;
  fonts: HintedFont[];
};

declare global {
  interface Window {
    firstPaint?: { look: Look; style?: HTMLStyleElement; photo?: Promise<string> };
  }
}

const KEY = 'paint:next';

export function saveHint(hint: Hint) {
  const value = JSON.stringify(hint);

  try {
    if (localStorage.getItem(KEY) !== value) {
      localStorage.setItem(KEY, value);
    }
  } catch (error) {
    console.error('Could not save the first paint:', error);
  }
}

export function firstLook(): Look | null {
  const { style, look } = window.firstPaint ?? {};

  return style && (look?.image || look?.paint) ? look : null;
}

export function leaveFirstPaint() {
  window.firstPaint?.style?.remove();
  delete window.firstPaint?.style;
}

export async function takeFirstPhoto(url: string) {
  const { photo, look } = window.firstPaint ?? {};

  if (!photo) {
    return null;
  }

  delete window.firstPaint!.photo;

  if (look?.url !== url) {
    void photo.then(URL.revokeObjectURL, () => {});
    return null;
  }

  return photo.catch(() => null);
}

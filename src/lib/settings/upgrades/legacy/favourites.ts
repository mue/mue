import { parse } from '@/lib/settings/upgrades/legacy/parse';

import offlineImages from '@/features/background/offline-images.json';

export function favouriteQuote(raw: string | undefined) {
  if (!raw) {
    return null;
  }

  const end = raw.lastIndexOf(' - ');
  const quote = end === -1 ? raw : raw.slice(0, end);
  const name = end === -1 ? '' : raw.slice(end + 3);
  const author = ['null', 'undefined'].includes(name) ? '' : name;

  return { quote, author, realAuthor: author || null, needsAuthorData: Boolean(author) };
}

const RENUMBERED_IMAGES: Record<string, number> = {
  'Ryan Hutton 2': 1,
  'Francesco De Tommaso 3': 2,
  'Andy Vu 4': 3,
  'Sergi Ferrete 9': 4,
  'Pixabay 12': 5,
};

const OFFLINE_IMAGE = /^.*src\/assets\/offline-images\/(\d+)\.webp$/;

export function favouritePhoto(raw: string | undefined) {
  const photo = parse<{ url?: string; credit?: string } | null>(raw, null);

  if (!photo?.url) {
    return null;
  }

  const [, match] = OFFLINE_IMAGE.exec(photo.url) ?? [];

  if (!match) {
    return photo;
  }

  const credit = photo.credit as keyof typeof offlineImages | undefined;
  const image = Number(match);
  const kept = !credit || offlineImages[credit]?.photo.includes(image);
  const current = kept ? image : RENUMBERED_IMAGES[`${credit} ${image}`];

  return current ? { ...photo, url: `offline-images/${current}.webp` } : null;
}

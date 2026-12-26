import type { PhotoInfo } from '@/features/background/media/look/transition';

export type Info = PhotoInfo & {
  url?: string;
  original?: string;
  id?: string;
  source?: string;
  description?: string;
  location?: string | { name?: string };
  camera?: string;
  category?: string;
  latitude?: number | string;
  longitude?: number | string;
  photographerURL?: string;
  photoURL?: string;
  pack_id?: string;
  pack_name?: string;
  views?: number;
  downloads?: number;
  likes?: number;
};

const MUE_PHOTO = /^https:\/\/cdn\.muetab\.com\/img\/[^/]+\/([^/.?]+)\./;

const muePage = (url = '') => {
  const id = MUE_PHOTO.exec(url)?.[1];

  return id && `https://mue.photos/p/${id}`;
};

export const linkTo = (info: Info) => {
  return info.photoURL || (info.private ? undefined : muePage(info.url) || info.url);
};

export const locationName = (location: Info['location']) => {
  return typeof location === 'string' ? location : location?.name || '';
};

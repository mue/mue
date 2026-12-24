import type { PhotoInfo } from '@/features/background/media/transition';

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

export const linkTo = (info: Info) => {
  return info.photoURL || (info.private ? undefined : info.url);
};

export const locationName = (location: Info['location']) => {
  return typeof location === 'string' ? location : location?.name || '';
};

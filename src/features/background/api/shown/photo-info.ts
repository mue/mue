export type PhotoInfo = {
  type?: string;
  hidden?: boolean;
  offline?: boolean;
  private?: boolean;
  url?: string;
  original?: string;
  id?: string;
  source?: string;
  credit?: string;
  description?: string;
  location?: string | { name?: string };
  camera?: string;
  category?: string;
  resolution?: string;
  latitude?: number | string;
  longitude?: number | string;
  photographerURL?: string;
  photoURL?: string;
  attribution_config?: unknown;
  pack_id?: string;
  pack_name?: string;
  pun?: string;
  colour?: string;
  blur_hash?: string | null;
  views?: number;
  downloads?: number;
  likes?: number;
};

const MUE_PHOTO = /^https:\/\/cdn\.muetab\.com\/img\/[^/]+\/([^/.?]+)\./;

const muePage = (url = '') => {
  const id = MUE_PHOTO.exec(url)?.[1];

  return id && `https://mue.photos/p/${id}`;
};

export const linkTo = (info: PhotoInfo) => {
  return info.photoURL || (info.private ? undefined : muePage(info.url) || info.url);
};

export const locationName = (location: PhotoInfo['location']) => {
  return typeof location === 'string' ? location : location?.name || '';
};

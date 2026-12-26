export type Photo = {
  photographer?: string;
  location?: string;
  url: { default?: string } | string;
  blur_hash?: string | null;
  colour?: string | null;
  photo_page?: string;
  photographer_page?: string;
  latitude?: number;
  longitude?: number;
  category?: string;
  camera?: string;
  views?: number;
  downloads?: number;
  likes?: number;
  description?: string;
  pun?: string;
  private?: boolean;
};

export const addressOf = ({ url }: Photo) => (typeof url === 'string' ? url : (url?.default ?? ''));

const UNSPLASH = /^https:\/\/images\.unsplash\.com\//;

export const withoutToken = (address: string) => {
  return UNSPLASH.test(address) ? address.split('?')[0]! : address;
};

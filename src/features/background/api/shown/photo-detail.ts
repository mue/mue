import { withoutToken } from '@/features/background/api/packs/photo';
import { locationName, type PhotoInfo } from '@/features/background/api/shown/photo-info';

export function photoDetail(info?: PhotoInfo) {
  if (!info?.url || info.private || info.offline || !/^https?:/.test(info.url)) {
    return undefined;
  }

  return {
    url: withoutToken(info.url),
    page: info.photoURL,
    credit: info.credit,
    location: locationName(info.location) || undefined,
    latitude: info.latitude,
    longitude: info.longitude,
    colour: info.colour,
    blurHash: info.blur_hash ?? undefined,
    category: info.category,
    source: info.source,
    pack: info.pack_id,
  };
}

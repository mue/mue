import { API_URL } from '@/config/constants';

import { photoDetail } from '@/features/background/api/shown/photo-detail';
import { locationName, type PhotoInfo } from '@/features/background/api/shown/photo-info';
import videoCheck from '@/features/background/media/files/video-check';
import { getProxiedImageUrl, isProxied } from '@/features/marketplace/api/images/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

const slug = (text: string) => text.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');

export async function download(info: PhotoInfo) {
  const video = videoCheck(info.url);
  const url = info.url ?? '';
  const address = info.private ? url : getProxiedImageUrl(url);

  if (isProxied(address)) {
    window.open(address, '_blank', 'noopener,noreferrer');
    postEvent('feature', 'Background download', photoDetail(info));
    return false;
  }

  const response = await fetch(address);
  const link = document.createElement('a');

  link.href = URL.createObjectURL(await response.blob());
  link.download = `mue-${slug(info.credit ?? '')}-${slug(locationName(info.location) || 'unknown')}.${video ? 'mp4' : 'jpg'}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  postEvent('feature', 'Background download', photoDetail(info));

  if (info.source === 'mue' && info.id) {
    fetch(`${API_URL}/images/${info.id}/download`, { method: 'POST' }).catch(() => {});
  }

  return true;
}

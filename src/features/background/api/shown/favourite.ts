import { getSetting, updateSetting } from '@/lib/settings';
import { readDataUrl } from '@/utils/files/read-data-url';

import { photoKey } from '@/features/background/api/shown/hidden-photos';
import { photoDetail } from '@/features/background/api/shown/photo-detail';
import type { PhotoInfo } from '@/features/background/api/shown/photo-info';
import { backgroundState, shownBackground, type Favourite } from '@/features/background/state';
import { withoutProxy } from '@/features/marketplace/api/images/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

const setFavourite = (favourite: Favourite | null) => backgroundState.setState({ favourite });

async function currentImage() {
  const element = document.getElementById('backgroundImage');
  const url = element?.style.backgroundImage.replace('url("', '').replace('")', '') ?? '';

  if (!url.startsWith('blob:')) {
    return url;
  }

  return readDataUrl(await (await fetch(url)).blob());
}

function locationText(location: unknown) {
  if (typeof location === 'string') {
    return location;
  }

  return (location as { name?: string } | undefined)?.name;
}

export async function toggleFavourite(info: PhotoInfo) {
  const type = getSetting('background.type');
  const shown = shownBackground.getState().data;

  if (backgroundState.getState().favourite) {
    setFavourite(null);
    postEvent('feature', 'Background unfavourite');
    return;
  }

  if (type === 'colour') {
    return;
  }

  if (type === 'random_colour' || type === 'random_gradient') {
    setFavourite({
      type,
      url: document.getElementById('backgroundImage')?.style.background ?? '',
    });
  } else if (type === 'custom' && shown?.id !== undefined) {
    setFavourite({ type, url: '', image: shown.id });
  } else {
    const url = await currentImage();

    if (!url) {
      return;
    }

    setFavourite(
      type === 'custom'
        ? { type, url }
        : {
            type,
            url: info.private ? url : withoutProxy(url),
            original: photoKey({ url: info.url, private: info.private }),
            private: info.private,
            credit: info.credit || '',
            location: locationText(info.location),
            camera: info.camera,
            resolution: '',
            offline: info.offline,
            pun: info.pun,
          },
    );
  }

  updateSetting('background.exclude', (hidden) => {
    return hidden.filter((key) => key !== photoKey(info));
  });

  postEvent('feature', 'Background favourite', photoDetail(info));
}

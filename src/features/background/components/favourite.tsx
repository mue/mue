import { MdStar, MdStarBorder } from 'react-icons/md';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { useStore } from 'zustand';
import { useSetting } from '@/lib/settings';
import { backgroundState, type Favourite } from '@/features/background/state';
import type { PhotoInfo } from '@/features/background/api/transition';

const setFavourite = (favourite: Favourite | null) => backgroundState.setState({ favourite });

async function currentImage() {
  const element = document.getElementById('backgroundImage');
  const url = element?.style.backgroundImage.replace('url("', '').replace('")', '') ?? '';
  if (!url.startsWith('blob:')) return url;
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

function locationText(location: unknown) {
  if (typeof location === 'string') return location;
  return (location as { name?: string } | undefined)?.name;
}

export function useFavourite(info: PhotoInfo) {
  const t = useT();
  const type = useSetting('background.type');
  const favourite = useStore(backgroundState, (state) => state.favourite);
  const favourited = Boolean(favourite);

  const toggle = async () => {
    if (favourited) {
      setFavourite(null);
      postEvent('feature', 'Background favourite');
      return;
    }
    if (type === 'colour') return;
    if (type === 'random_colour' || type === 'random_gradient') {
      setFavourite({
        type,
        url: document.getElementById('backgroundImage')?.style.background ?? '',
      });
    } else {
      const url = await currentImage();
      if (!url) return;
      setFavourite(
        type === 'custom'
          ? { type, url }
          : {
              type,
              url,
              credit: info.credit || '',
              location: locationText(info.location),
              camera: info.camera,
              resolution: '',
              offline: info.offline,
              pun: info.pun,
            },
      );
    }
    postEvent('feature', 'Background unfavourite');
  };

  return {
    hidden: type === 'colour',
    favourited,
    label: favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite'),
    toggle,
    Icon: favourited ? MdStar : MdStarBorder,
  };
}

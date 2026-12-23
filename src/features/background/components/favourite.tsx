import { MdStar, MdStarBorder } from 'react-icons/md';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { resetSetting, setSetting, useSetting } from '@/lib/settings';
import type { PhotoInfo } from '@/features/background/api/transition';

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
  const type = useSetting('backgroundType');
  const favourite = useSetting('favourite');
  const favourited = Boolean(favourite);

  const toggle = async () => {
    if (favourited) {
      resetSetting('favourite');
      variables.stats.postEvent('feature', 'Background favourite');
      return;
    }
    if (type === 'colour') return;
    if (type === 'random_colour' || type === 'random_gradient') {
      setSetting(
        'favourite',
        JSON.stringify({ type, url: document.getElementById('backgroundImage')?.style.background }),
      );
    } else {
      const url = await currentImage();
      if (!url) return;
      setSetting(
        'favourite',
        JSON.stringify(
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
        ),
      );
    }
    variables.stats.postEvent('feature', 'Background unfavourite');
  };

  return {
    hidden: type === 'colour',
    favourited,
    label: favourited ? t('widgets.quote.unfavourite') : t('widgets.quote.favourite'),
    toggle,
    Icon: favourited ? MdStar : MdStarBorder,
  };
}

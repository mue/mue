import offlineImages from '@/features/background/offline-images.json';
import { setRawSetting } from '@/lib/settings';

type Photographers = Record<string, { photo: number[] }>;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)] as T;

export function getOfflineImage(type: string) {
  const images = offlineImages as Photographers;
  const photographer = pick(Object.keys(images));
  const image = pick(images[photographer]?.photo ?? []);

  const background = {
    url: `src/assets/offline-images/${image}.webp`,
    type,
    photoInfo: { offline: true, credit: photographer },
  };

  setRawSetting('currentBackground', JSON.stringify(background));
  return background;
}

import { createStore } from 'zustand/vanilla';

import type { getSetting } from '@/lib/settings';
import { createPersistedStore } from '@/lib/storage/persisted';

import type { Photo } from '@/features/background/api/packs/photo';
import type { PhotoInfo } from '@/features/background/api/shown/photo-info';

export type BackgroundData = {
  id?: number;
  url?: string;
  style?: string;
  type?: string;
  source?: string;
  video?: boolean;
  photoInfo?: PhotoInfo;
  chosenFor?: string;
};

export const shownBackground = createStore<{
  data?: BackgroundData | null;
  arriving?: PhotoInfo;
}>()(() => ({}));

export type Favourite = { type: string; url: string; image?: number } & PhotoInfo;

type BackgroundType = ReturnType<typeof getSetting<'background.type'>>;

export type HiddenPhoto = { url?: string; title?: string; credit?: string };

export type PackCache = { photos: Photo[]; fetchedAt: number };

export const backgroundState = createPersistedStore(
  'state:background',
  {
    current: null as BackgroundData | null,
    startTime: 0,
    recent: [] as string[],
    favourite: null as Favourite | null,
    next: null as number | null,
    prepared: null as BackgroundData | null,
    waitingPack: null as { id: string; previousType: BackgroundType } | null,
    history: [] as BackgroundData[],
    returning: null as BackgroundData | null,
    hidden: {} as Record<string, HiddenPhoto>,
    packCache: {} as Record<string, PackCache>,
  },
  { split: true },
);

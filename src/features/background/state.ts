import { createStore } from 'zustand/vanilla';

import type { getSetting } from '@/lib/settings';
import { createPersistedStore } from '@/lib/storage/persisted';

import type { Photo } from '@/features/background/api/photo-pack-api';
import type { PhotoInfo } from '@/features/background/media/transition';

export type BackgroundData = {
  id?: number;
  url?: string;
  style?: string;
  type?: string;
  source?: string;
  video?: boolean;
  photoInfo?: PhotoInfo;
};

export const shownBackground = createStore<{ data?: BackgroundData | null }>()(() => ({}));

export type Favourite = { type: string; url: string } & PhotoInfo;

type BackgroundType = ReturnType<typeof getSetting<'background.type'>>;

export type PackCache = { photos: Photo[]; fetchedAt: number };

export const backgroundState = createPersistedStore(
  'state:background',
  {
    current: null as BackgroundData | null,
    startTime: 0,
    recent: [] as string[],
    favourite: null as Favourite | null,
    next: null as number | null,
    waitingPack: null as { id: string; previousType: BackgroundType } | null,
    packCache: {} as Record<string, PackCache>,
  },
  { split: true },
);

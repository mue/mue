import { createPersistedStore } from '@/lib/storage/persisted';

import type { Photo } from '@/features/background/api/photo-pack-api';
import type { PhotoInfo } from '@/features/background/media/transition';

export type BackgroundData = {
  id?: number;
  url?: string;
  style?: string;
  type?: string;
  video?: boolean;
  photoInfo?: PhotoInfo;
};

export type Favourite = { type: string; url: string } & PhotoInfo;

export type PackCache = { photos: Photo[]; fetchedAt: number };

export const backgroundState = createPersistedStore(
  'state:background',
  {
    current: null as BackgroundData | null,
    startTime: 0,
    recent: [] as string[],
    favourite: null as Favourite | null,
    next: null as number | null,
    packCache: {} as Record<string, PackCache>,
  },
  { split: true },
);

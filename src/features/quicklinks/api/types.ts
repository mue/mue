export type IconType = 'auto' | 'custom_url' | 'custom_upload' | 'emoji' | 'letter';

export type QuickLink = {
  key?: string;
  name: string;
  url: string;
  icon?: string;
  iconType?: IconType | string;
  iconData?: unknown;
  iconFallbacks?: string[];
  groupId?: string | null;
  order?: number;
  bookmarkId?: string | null;
  bookmarkSource?: string | null;
  lastSynced?: number | null;
  syncEnabled?: boolean;
  customColor?: string | null;
  hideLabel?: boolean;
  createdAt?: number;
  updatedAt?: number;
  accessCount?: number;
  lastAccessed?: number | null;
};

export type QuickLinksConfig = ReturnType<
  typeof import('@/features/quicklinks/api/config-utils').getDefaultConfig
>;

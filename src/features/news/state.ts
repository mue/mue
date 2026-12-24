import { createPersistedStore } from '@/lib/storage/persisted';

export type Story = { title: string; link: string; time: number | null; image: string | null };
export type StoredFeed = { stories: Story[]; fetched: number };

export const newsState = createPersistedStore('state:news', {
  feeds: {} as Record<string, StoredFeed>,
});

import { NEWS_SOURCES } from '@/features/news/sources';

export type NewsFeed = { url: string; title: string };

export const newsSettings = {
  enabled: false,
  zoom: 100,
  name: '',
  feeds: [NEWS_SOURCES[0]] as NewsFeed[],
  count: 5,
  images: false,
};

import type { NewsFeed } from '@/features/news/settings';

export const NEWS_SOURCES = [
  { title: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' },
  { title: 'Sky News', url: 'https://feeds.skynews.com/feeds/rss/home.xml' },
  { title: 'The New York Times', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
  { title: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { title: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
  { title: 'Hacker News', url: 'https://hnrss.org/frontpage' },
] as const;

export const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export const feedName = ({ url, title }: NewsFeed) => title.trim() || siteOf(url);

import { useQueries, type UseQueryResult } from '@tanstack/react-query';

import { NEWS_FEED_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';

import type { NewsFeed } from '@/features/news/settings';
import { newsState, type StoredFeed, type Story } from '@/features/news/state';

export const REFRESH_INTERVAL = 30 * 60 * 1000;

const MAX_STORED = 20;

type Answer = { url: string; title: string; stories: Story[] };

export type Headline = Story & { source: string };

const isWebAddress = (address: string | null) => {
  return address !== null && /^https?:\/\//i.test(address) && URL.canParse(address);
};

export class FeedError extends Error {
  constructor(readonly reason: string) {
    super(`Could not read the feed: ${reason}`);
  }
}

export async function fetchFeed(url: string, signal?: AbortSignal): Promise<Answer> {
  const response = await fetch(NEWS_FEED_URL, { method: 'POST', body: url, signal });
  const answer = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new FeedError(answer.error ?? 'unreachable');
  }

  const stories = (answer as Answer).stories
    .filter(({ link }) => isWebAddress(link))
    .map((story) => ({ ...story, image: isWebAddress(story.image) ? story.image : null }));

  return { ...answer, stories };
}

export function storeFeed(url: string, stories: Story[]) {
  const stored = { stories, fetched: Date.now() };
  const feeds = Object.entries({ ...newsState.getState().feeds, [url]: stored });

  const recent = feeds.toSorted(([, a], [, b]) => b.fetched - a.fetched).slice(0, MAX_STORED);

  newsState.setState({ feeds: Object.fromEntries(recent) });
  return stored;
}

const combine = (results: UseQueryResult<StoredFeed>[]) => ({
  feeds: results.map(({ data }) => data?.stories ?? []),
  loading: results.some(({ isLoading }) => isLoading),
  fetching: results.some(({ isFetching }) => isFetching),
  refresh: () => results.forEach(({ refetch }) => void refetch()),
});

export function useFeeds(feeds: NewsFeed[]) {
  const offline = useOffline();

  const results = useQueries({
    queries: feeds.map(({ url }) => {
      const stored = newsState.getState().feeds[url];

      return {
        queryKey: ['news', url],
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          return storeFeed(url, (await fetchFeed(url, signal)).stories);
        },
        initialData: stored,
        initialDataUpdatedAt: stored?.fetched,
        staleTime: REFRESH_INTERVAL,
        refetchInterval: REFRESH_INTERVAL,
        enabled: !offline,
      };
    }),
    combine,
  });

  return { ...results, offline };
}

export function pickHeadlines(feeds: { source: string; stories: Story[] }[], count: number) {
  const queues = feeds.map(({ source, stories }) => {
    return stories
      .map((story): Headline => ({ ...story, source }))
      .toSorted((a, b) => (b.time ?? 0) - (a.time ?? 0));
  });

  const picked = new Map<string, Headline>();

  for (
    let round = 0;
    picked.size < count && queues.some((queue) => round < queue.length);
    round++
  ) {
    for (const queue of queues) {
      const story = queue[round];

      if (story && picked.size < count && !picked.has(story.link)) {
        picked.set(story.link, story);
      }
    }
  }

  return [...picked.values()].toSorted((a, b) => (b.time ?? 0) - (a.time ?? 0));
}

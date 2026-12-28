import { cn } from 'cn';
import { RefreshCwIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { GlassAction } from '@/components/ui/glass-action';
import { SmoothImage } from '@/components/ui/smooth-image';
import { useAlignedNow } from '@/hooks/use-zoned-now';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useWidgetScope, useZoom } from '@/lib/settings';
import { timeAgo } from '@/utils/format/units';

import { pickHeadlines, useFeeds, type Headline } from '@/features/news/api/feeds';
import type { NewsFeed } from '@/features/news/settings';
import { feedName } from '@/features/news/sources';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';
import { editorPath } from '@/features/widgets/editor/route';

const NO_FEEDS: NewsFeed[] = [];

type RowProps = { story: Headline; now: number; images: boolean };

function HeadlineRow({ story, now, images }: RowProps) {
  const language = useLanguage();

  return (
    <li>
      <a
        href={story.link}
        target="_blank"
        rel="noopener noreferrer"
        data-part="story"
        className="flex items-start gap-3 px-4 py-2.5 text-glass-foreground no-underline transition-colors duration-150 hover:bg-glass-foreground/8 focus-visible:ring-2 focus-visible:ring-glass-foreground focus-visible:ring-inset"
      >
        <span className="min-w-0 flex-1">
          <span className="line-clamp-3 text-[14px] leading-snug font-medium wrap-anywhere">
            {story.title}
          </span>

          <span className="mt-0.5 flex gap-1.5 text-[12px] text-glass-muted">
            <span className="truncate">{story.source}</span>

            {story.time !== null && (
              <span className="shrink-0 before:me-1.5 before:content-['·']">
                {timeAgo(story.time, now, language)}
              </span>
            )}
          </span>
        </span>

        {images && story.image && (
          <SmoothImage
            src={story.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(event) => (event.currentTarget.hidden = true)}
            className="size-14 shrink-0 rounded-(--radius-control) object-cover"
          />
        )}
      </a>
    </li>
  );
}

type Props = { preview?: boolean };

function News({ preview = false }: Props) {
  const t = useT();
  const id = useWidgetScope();
  const zoom = useZoom('news.zoom');
  const chosen = useSetting('news.feeds');
  const count = useSetting('news.count');
  const images = useSetting('news.images');
  const now = useAlignedNow(60_000).getTime();

  const sources = preview ? NO_FEEDS : chosen;

  const { feeds, loading, fetching, refresh, offline } = useFeeds(sources);

  const headlines = preview
    ? (['first', 'second'] as const).map((key) => ({
        title: t(`news.settings.sample.${key}`),
        source: t('news.settings.sample.source'),
        link: `#${key}`,
        time: now - 3_600_000,
        image: null,
      }))
    : pickHeadlines(
        sources.map((feed, index) => ({ source: feedName(feed), stories: feeds[index] ?? [] })),
        count,
      );

  const message = 'flex flex-col items-center gap-3 px-4 pt-2 pb-5 text-center text-glass-muted';

  const button =
    'cursor-pointer rounded-(--radius-control) border-0 bg-glass-foreground/10 px-3 py-1.5 text-[13px] font-medium text-glass-foreground [font-family:inherit] hover:bg-glass-foreground/20 focus-visible:ring-2 focus-visible:ring-glass-foreground';

  return (
    <WidgetCard
      type="news"
      zoom={zoom}
      className="news"
      subtitle={sources.length === 1 ? feedName(sources[0]!) : undefined}
      actions={
        !offline && (
          <GlassAction label={t('refresh.settings.title')} onClick={refresh} disabled={fetching}>
            <RefreshCwIcon className={cn(fetching && 'animate-spin motion-reduce:animate-none')} />
          </GlassAction>
        )
      }
    >
      {headlines.length > 0 ? (
        <ul className="m-0 max-h-[60vh] list-none divide-y divide-glass-foreground/10 overflow-y-auto p-0 pb-1">
          {headlines.map((story) => (
            <HeadlineRow key={story.link} story={story} now={now} images={images && !offline} />
          ))}
        </ul>
      ) : loading && !offline ? (
        <div
          role="status"
          aria-label={t('app.loading')}
          className="flex flex-col gap-4 px-4 pt-2 pb-5"
        >
          {[0, 1, 2].map((line) => (
            <span
              key={line}
              className="block h-9 animate-pulse rounded-[6px] bg-glass-foreground/10 motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className={message}>
          {t('news.widget.no_sources')}
          <button type="button" className={button} onClick={() => navigate(editorPath(id))}>
            {t('news.widget.choose')}
          </button>
        </div>
      ) : (
        <div className={message}>
          {offline ? t('marketplace.offline.description') : t('news.widget.failed')}

          {!offline && (
            <button type="button" className={button} onClick={refresh}>
              {t('news.widget.try_again')}
            </button>
          )}
        </div>
      )}
    </WidgetCard>
  );
}

export default News;

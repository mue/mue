import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';
import { ArrowUpRightIcon, CopyIcon, ShareIcon, StarIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { glassAction } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { setSharedQuote } from '@/lib/ui';

import { copyQuote, toggleFavouriteQuote } from '@/features/quote/api/quote-actions';
import type { QuoteData } from '@/features/quote/api/quote-loader';
import { AuthorImage } from '@/features/quote/components/author-image';
import { useSettingOf } from '@/features/quote/hooks/use-followed-quote';
import { quoteSlot, quoteState } from '@/features/quote/state';

const link =
  'inline-flex max-w-full cursor-pointer items-center gap-1 rounded-[4px] border-0 bg-transparent p-0 text-start text-[13px] text-inherit underline decoration-current/35 underline-offset-3 [font-family:inherit] hover:decoration-current focus-visible:ring-2 focus-visible:ring-glass-foreground';

const appear = 'animate-in fade-in duration-300 motion-reduce:animate-none';

function Placeholder({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'block animate-pulse rounded-[4px] bg-glass-foreground/12 motion-reduce:animate-none',
        className,
      )}
    />
  );
}

function Reveal({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div
      inert={!shown}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-out-expo motion-reduce:transition-none',
        shown ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-5 items-center justify-between gap-4 pt-2">
      <dt className="shrink-0 text-glass-muted">{label}</dt>
      <dd className="m-0 min-w-0 text-end wrap-break-word">{children}</dd>
    </div>
  );
}

function Actions({ scope }: { scope: string }) {
  const t = useT();

  const favourited = useStore(quoteState, (state) => {
    const { current, favourite } = quoteSlot(state, scope);

    return favourite !== null && favourite.quote === current?.quote;
  });

  const buttons = [
    { label: t('quote.widget.copy'), icon: <CopyIcon />, run: () => copyQuote(scope) },
    {
      label: favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite'),
      icon: <StarIcon fill={favourited ? 'currentColor' : 'none'} />,
      run: () => toggleFavouriteQuote(scope),
    },
    { label: t('quote.widget.share'), icon: <ShareIcon />, run: () => setSharedQuote(scope) },
  ];

  return (
    <div className="mt-3.5 flex gap-2">
      {buttons.map(({ label, icon, run }) => (
        <Hint key={label} label={label} side="top">
          <button type="button" aria-label={label} className={glassAction} onClick={run}>
            {icon}
          </button>
        </Hint>
      ))}
    </div>
  );
}

type Props = { id: string; quote: QuoteData; loading: boolean };

export function InfoPopover({ id, quote, loading }: Props) {
  const t = useT();
  const showImage = useSetting('quoteInfo.image');
  const linked = useSetting('quoteInfo.link');
  const type = useSettingOf('quote.type', id);
  const offline = useSetting('app.offlineMode');

  const { author, realAuthor, authorOccupation, authorDescription, authorlink, packId } = quote;

  const about = authorDescription || authorOccupation;
  const looked = Boolean(about || authorlink || quote.authorimglicense);
  const kind = type === 'custom' ? 'custom' : offline ? 'offline' : 'pack';
  const source =
    (kind === 'pack' && quote.packName) || t(`quote.widget.info.source.options.${kind}`);

  return (
    <Popover.Portal>
      <Popover.Content
        aria-label={t('quote.widget.info.title')}
        aria-busy={loading}
        sideOffset={8}
        collisionPadding={8}
        className="glass z-50 box-border max-h-(--radix-popover-content-available-height) w-[320px] max-w-[calc(100vw-16px)] overflow-y-auto p-4 text-[13px] outline-hidden duration-200 ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:data-[side=bottom]:slide-in-from-top-1 data-[state=open]:data-[side=top]:slide-in-from-bottom-1 motion-reduce:animate-none"
      >
        <div className="flex min-h-14 items-center gap-3">
          {showImage && <AuthorImage quote={quote} size={56} className="size-14" />}

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Tooltip label={author}>
              <span className="truncate text-[15px] leading-5 font-medium">{author}</span>
            </Tooltip>

            {loading && <Placeholder className="my-0.5 h-3 w-2/3" />}

            {about && (
              <span
                className={cn(
                  appear,
                  'line-clamp-2 leading-[17px] text-glass-muted first-letter:uppercase',
                )}
              >
                {about}
              </span>
            )}
          </div>
        </div>

        <dl className="m-0 mt-1.5">
          {realAuthor && realAuthor !== author && (
            <Detail label={t('quote.widget.info.original_author')}>{realAuthor}</Detail>
          )}

          <Detail label={t('quote.widget.info.source.title')}>
            {packId ? (
              <button
                type="button"
                className={link}
                onClick={() => navigate(`/discover/item/${packId}`)}
              >
                {source}
                <ArrowUpRightIcon className="shrink-0 text-[14px] text-glass-muted" />
              </button>
            ) : (
              source
            )}
          </Detail>

          <Reveal shown={linked && (loading || Boolean(authorlink))}>
            <Detail label={t('quote.widget.info.wikipedia')}>
              {authorlink ? (
                <a
                  href={authorlink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(link, appear)}
                >
                  {t('quote.widget.info.view_article')}
                  <ArrowUpRightIcon className="shrink-0 text-[14px] text-glass-muted" />
                </a>
              ) : (
                <Placeholder className="h-3 w-20" />
              )}
            </Detail>
          </Reveal>
        </dl>

        <Actions scope={id} />

        <Reveal shown={loading || looked}>
          <p className="m-0 pt-3 text-[12px] leading-[1.4] text-pretty text-glass-muted">
            {t('quote.widget.info.warning')}
          </p>
        </Reveal>
      </Popover.Content>
    </Popover.Portal>
  );
}

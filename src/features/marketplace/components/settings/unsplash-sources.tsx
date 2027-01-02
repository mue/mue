import { useQueries, useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Popover } from 'radix-ui';
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import { useDebounce } from 'use-debounce';

import { menuContent } from '@/components/settings/controls/menu-classes';
import { SearchInput } from '@/components/settings/controls/search-input';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { matchesText } from '@/utils/values/matches-text';
import { toggled } from '@/utils/values/toggled';

import {
  fetchCollection,
  fetchTopics,
  findCollections,
  listOf,
  photoTopics,
} from '@/features/marketplace/api/unsplash';
import {
  PictureTile,
  pictureTiles,
  TileImage,
} from '@/features/marketplace/components/settings/picture-tile';
import { chips, UnsplashChip } from '@/features/marketplace/components/settings/unsplash-chip';

const DAY = 24 * 60 * 60 * 1000;
const TYPING_PAUSE = 500;
const SHORTEST_SEARCH = 2;
const MUE_LANDSCAPES = 'SxeKQtPuR0U';

type Key = 'topics' | 'collections';

type Props = {
  topics?: string;
  collections?: string;
  onChange: (key: Key, value: string) => void;
};

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {title && <span className="text-[13px] font-semibold">{title}</span>}
      <div className={chips}>{children}</div>
    </div>
  );
}

export function UnsplashSources({ topics, collections, onChange }: Props) {
  const t = useT();
  const offline = useOffline();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [text] = useDebounce(query.trim(), TYPING_PAUSE);

  const ids = listOf(collections);
  const chosen = listOf(topics);
  const searching = !offline && text.length >= SHORTEST_SEARCH;

  const { data: known = [] } = useQuery({
    queryKey: ['unsplash', 'topics'],
    queryFn: ({ signal }) => fetchTopics(signal),
    select: photoTopics,
    staleTime: DAY,
    enabled: !offline,
  });

  const chosenCollections = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['unsplash', 'collection', id],
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchCollection(id, signal),
      staleTime: DAY,
      enabled: !offline,
      retry: false,
    })),
  });

  const { data: mix } = useQuery({
    queryKey: ['unsplash', 'collection', MUE_LANDSCAPES],
    queryFn: ({ signal }) => fetchCollection(MUE_LANDSCAPES, signal),
    staleTime: DAY,
    enabled: !offline && ids.length === 0 && chosen.length === 0,
    retry: false,
  });

  const found = useQuery({
    queryKey: ['unsplash', 'collections', text],
    queryFn: ({ signal }) => findCollections(text, signal),
    staleTime: DAY,
    enabled: searching,
    retry: false,
  });

  const coverOf = (slug: string) =>
    known.find((topic) => topic.slug === slug)?.cover_photo?.urls.small;
  const countOf = (count?: number) => {
    return count === undefined ? undefined : t('background.settings.source.photo_count', { count });
  };

  const matching = known.filter(({ title }) => matchesText(query.trim(), title));
  const search = t('marketplace.unsplash.search');

  const toggleTopic = (slug: string) => onChange('topics', toggled(chosen, slug).join(','));
  const toggle = (id: string) => onChange('collections', toggled(ids, id).join(','));

  const show = (next: boolean) => {
    setOpen(next);

    if (!next) {
      setQuery('');
    }
  };

  const moveIn = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      setOpen(true);
    }

    const first = panel.current?.querySelector('button');
    const enters = event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey);

    if (enters && first) {
      event.preventDefault();
      first.focus();
    }
  };

  const moveOut = (event: KeyboardEvent) => {
    const buttons = [...(panel.current?.querySelectorAll('button') ?? [])];
    const edge = event.shiftKey ? buttons[0] : buttons.at(-1);

    if (event.key === 'Tab' && document.activeElement === edge) {
      event.preventDefault();
      anchor.current?.querySelector('input')?.focus();
      show(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <Popover.Root open={open && !offline} onOpenChange={show}>
        <Popover.Anchor asChild>
          <div
            ref={anchor}
            className="flex"
            data-own-arrows={open || undefined}
            onKeyDown={moveIn}
            role="presentation"
          >
            <SearchInput
              value={query}
              placeholder={search}
              onOpen={() => setOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setOpen(true);
              }}
            />
          </div>
        </Popover.Anchor>

        <Popover.Portal>
          <Popover.Content
            ref={panel}
            onKeyDown={moveOut}
            aria-label={search}
            sideOffset={4}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onEscapeKeyDown={() => anchor.current?.querySelector('input')?.focus()}
            onInteractOutside={(event) => {
              if (anchor.current?.contains(event.target as Node)) {
                event.preventDefault();
              }
            }}
            className={cn(
              menuContent,
              'box-border flex max-h-[min(380px,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) flex-col gap-4 overflow-y-auto p-3.5',
            )}
          >
            {matching.length > 0 && (
              <Section title={searching ? t('marketplace.unsplash.topics') : undefined}>
                {matching.map(({ slug, title, cover_photo }) => (
                  <UnsplashChip
                    key={slug}
                    name={title}
                    picture={cover_photo?.urls.small}
                    on={chosen.includes(slug)}
                    onClick={() => toggleTopic(slug)}
                  />
                ))}
              </Section>
            )}

            {searching && (
              <Section title={t('marketplace.unsplash.collections')}>
                {found.data?.map(({ id, title, cover }) => (
                  <UnsplashChip
                    key={id}
                    name={title}
                    picture={cover}
                    on={ids.includes(id)}
                    onClick={() => toggle(id)}
                  />
                ))}

                {!found.data?.length && (
                  <span role="status" className="text-[13px] text-muted-foreground">
                    {found.isPending && t('app.loading')}
                    {found.isError && t('marketplace.unsplash.failed')}
                    {found.data && t('marketplace.unsplash.no_matches', { query: text })}
                  </span>
                )}
              </Section>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <span className="text-[14px] font-medium">{t('marketplace.unsplash.showing')}</span>
      <div className={pictureTiles}>
        {chosen.length === 0 && ids.length === 0 && (
          <PictureTile on name={t('marketplace.unsplash.mix')}>
            <TileImage src={mix?.cover} />
          </PictureTile>
        )}

        {chosen.map((slug) => {
          const topic = known.find((item) => item.slug === slug);
          const name = topic?.title ?? slug;

          return (
            <PictureTile
              key={slug}
              on
              removes
              name={name}
              note={countOf(topic?.total_photos)}
              label={`${t('common.actions.remove')} ${name}`}
              onClick={() => toggleTopic(slug)}
            >
              <TileImage src={coverOf(slug)} />
            </PictureTile>
          );
        })}

        {ids.map((id, index) => {
          const collection = chosenCollections[index]?.data;
          const name = collection?.title ?? id;

          return (
            <PictureTile
              key={id}
              on
              removes
              name={name}
              note={countOf(collection?.count)}
              label={`${t('common.actions.remove')} ${name}`}
              onClick={() => toggle(id)}
            >
              <TileImage src={collection?.cover} />
            </PictureTile>
          );
        })}
      </div>
    </div>
  );
}

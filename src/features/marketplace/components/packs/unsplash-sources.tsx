import { IconButton } from '@mue/ui/button';
import { useQueries, useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { CheckIcon, PlusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';

import { ChipSelect } from '@/components/settings/controls/chip-select';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Row } from '@/components/settings/row';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';

import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import {
  fetchCollection,
  fetchTopics,
  findCollections,
  listOf,
  type Collection,
} from '@/features/marketplace/api/unsplash';

const DAY = 24 * 60 * 60 * 1000;
const TYPING_PAUSE = 500;
const SHORTEST_SEARCH = 2;

type Toggle = (id: string) => void;
type Key = 'topics' | 'collections';

type Props = {
  topics?: string;
  collections?: string;
  onChange: (key: Key, value: string) => void;
};

function Cover({ cover, colour, className }: Partial<Collection> & { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('block shrink-0 overflow-hidden bg-muted', className)}
      style={{ background: colour ?? undefined }}
    >
      {cover && (
        <img
          src={getProxiedImageUrl(cover)}
          alt=""
          loading="lazy"
          className="block size-full object-cover"
        />
      )}
    </span>
  );
}

function Chosen({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  const t = useT();
  const offline = useOffline();

  const found = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['unsplash', 'collection', id],
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchCollection(id, signal),
      staleTime: DAY,
      enabled: !offline,
      retry: false,
    })),
  });

  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {ids.map((id, index) => {
        const collection = found[index]?.data;
        const title = collection?.title ?? id;

        return (
          <li key={id} className="flex items-center gap-3">
            <Cover {...collection} className="size-10 rounded-[8px]" />
            <span className="min-w-0 flex-1 truncate text-[14px]">{title}</span>

            <IconButton
              variant="ghost"
              size="sm"
              label={`${t('common.actions.remove')} ${title}`}
              onClick={() => onRemove(id)}
            >
              <XIcon />
            </IconButton>
          </li>
        );
      })}
    </ul>
  );
}

function Results({ text, ids, onToggle }: { text: string; ids: string[]; onToggle: Toggle }) {
  const t = useT();

  const { data, isPending, isError } = useQuery({
    queryKey: ['unsplash', 'collections', text],
    queryFn: ({ signal }) => findCollections(text, signal),
    staleTime: DAY,
    retry: false,
  });

  if (isPending) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index} className="h-[132px] animate-pulse rounded-[10px] bg-muted" />
        ))}
      </div>
    );
  }

  if (isError || data.length === 0) {
    return (
      <p role="status" className="m-0 py-2 text-[13px] text-muted-foreground">
        {isError
          ? t('marketplace.unsplash.failed')
          : t('marketplace.unsplash.no_matches', { query: text })}
      </p>
    );
  }

  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 p-0">
      {data.map((collection) => {
        const chosen = ids.includes(collection.id);

        return (
          <li key={collection.id}>
            <button
              type="button"
              aria-pressed={chosen}
              onClick={() => onToggle(collection.id)}
              className={cn(
                'group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-[10px] border-0 bg-muted p-0 text-start text-foreground ring-1 ring-border [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
                chosen && 'ring-2 ring-brand',
              )}
            >
              <Cover {...collection} className="h-20 w-full" />

              <span
                aria-hidden
                className={cn(
                  'absolute end-2 top-2 grid size-7 place-items-center rounded-full text-[15px]',
                  chosen ? 'bg-brand text-primary-foreground' : 'bg-background text-foreground',
                )}
              >
                {chosen ? <CheckIcon /> : <PlusIcon />}
              </span>

              <span className="flex w-full min-w-0 flex-col gap-0.5 px-2.5 py-2">
                <span className="truncate text-[13px] font-medium">{collection.title}</span>

                <span className="truncate text-[12px] text-muted-foreground">
                  {t('background.settings.source.photo_count', { count: collection.count })}
                  {collection.author && ` · ${t('marketplace.by', { author: collection.author })}`}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function UnsplashSources({ topics, collections, onChange }: Props) {
  const t = useT();
  const offline = useOffline();

  const [query, setQuery] = useState('');
  const [text] = useDebounce(query.trim(), TYPING_PAUSE);

  const ids = listOf(collections);
  const chosenTopics = listOf(topics);

  const { data: known = [] } = useQuery({
    queryKey: ['unsplash', 'topics'],
    queryFn: ({ signal }) => fetchTopics(signal),
    staleTime: DAY,
    enabled: !offline,
  });

  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];

    onChange('collections', next.join(','));
  };

  return (
    <>
      <Row
        stacked
        title={t('marketplace.unsplash.topics')}
        description={
          !ids.length && !chosenTopics.length && t('marketplace.unsplash.nothing_chosen')
        }
      >
        <ChipSelect
          label={t('marketplace.unsplash.topics')}
          value={chosenTopics}
          options={known.map(({ slug, title }) => ({ name: slug, label: title }))}
          onChange={(next) => onChange('topics', next.join(','))}
        />
      </Row>

      <Row stacked title={t('marketplace.unsplash.collections')}>
        {ids.length > 0 && <Chosen ids={ids} onRemove={toggle} />}

        <SearchInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('marketplace.unsplash.search')}
        />

        {!offline && text.length >= SHORTEST_SEARCH && (
          <Results text={text} ids={ids} onToggle={toggle} />
        )}
      </Row>
    </>
  );
}

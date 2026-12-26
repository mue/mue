import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';

import { ChipSelect } from '@/components/settings/controls/chip-select';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Row } from '@/components/settings/row';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';

import { fetchTopics, listOf } from '@/features/marketplace/api/unsplash';
import {
  ChosenCollections,
  FoundCollections,
} from '@/features/marketplace/components/settings/unsplash-collections';

const DAY = 24 * 60 * 60 * 1000;
const TYPING_PAUSE = 500;
const SHORTEST_SEARCH = 2;

type Key = 'topics' | 'collections';

type Props = {
  topics?: string;
  collections?: string;
  onChange: (key: Key, value: string) => void;
};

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
        {ids.length > 0 && <ChosenCollections ids={ids} onRemove={toggle} />}

        <SearchInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('marketplace.unsplash.search')}
        />

        {!offline && text.length >= SHORTEST_SEARCH && (
          <FoundCollections text={text} ids={ids} onToggle={toggle} />
        )}
      </Row>
    </>
  );
}

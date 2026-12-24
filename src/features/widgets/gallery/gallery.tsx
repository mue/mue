import { Segmented } from '@mue/ui/segmented';
import { Skeleton } from '@mue/ui/skeleton';
import { CompassIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

import { WIDGET_CATEGORIES } from '@/features/widgets/define';
import { useBuiltInEntries, type GalleryEntry } from '@/features/widgets/gallery/entries';
import { useLibraryEntries } from '@/features/widgets/gallery/library-entries';
import { useShelfEntries } from '@/features/widgets/gallery/shelf-entries';
import { GalleryCard } from '@/features/widgets/gallery/widget-card';

const FILTERS = ['all', ...WIDGET_CATEGORIES] as const;
const PLACEHOLDERS = 8;

const grid = 'm-0 grid list-none grid-cols-4 max-md:grid-cols-2 gap-2 p-0';

function Cards({ entries }: { entries: GalleryEntry[] }) {
  return (
    <ul className={grid}>
      {entries.map((entry) => (
        <GalleryCard key={entry.id} {...entry} />
      ))}
    </ul>
  );
}

function Placeholders() {
  return (
    <div aria-hidden className={grid}>
      {Array.from({ length: PLACEHOLDERS }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-[12px] bg-card p-2 ring-1 ring-border"
        >
          <Skeleton className="h-24" />
          <Skeleton className="ms-1.5 h-3.5 w-1/2" />
          <Skeleton className="ms-1.5 mb-1.5 h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}

export function Gallery() {
  const t = useT();
  const builtIn = useBuiltInEntries();
  const library = useLibraryEntries();
  const shelf = useShelfEntries();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();

  const matching = (entries: GalleryEntry[]) => {
    return entries.filter(({ name, about, author, category }) => {
      const words = [name, about, author].join(' ').toLowerCase();

      return (filter === 'all' || category === filter) && words.includes(needle);
    });
  };

  const onShelf = new Set(shelf.entries.map(({ id }) => id));
  const own = matching([...builtIn, ...library].filter(({ id }) => !onShelf.has(id)));
  const shelved = matching(shelf.entries);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label={t('widgets.settings.add')}
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((value) => ({
            value,
            label: t(`widgets.settings.filters.${value}`),
          }))}
        />

        <div className="flex min-w-0 flex-1 basis-48">
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('widgets.settings.search')}
          />
        </div>
      </div>

      {own.length > 0 && <Cards entries={own} />}

      {(shelved.length > 0 || shelf.loading) && (
        <div className="mt-5 flex flex-col gap-3">
          <Group
            title={t('marketplace.shelf.title')}
            action={
              <Button
                onClick={() => navigate('/discover/widgets')}
                icon={<CompassIcon />}
                label={t('app.tabs.discover')}
              />
            }
          />

          {shelved.length > 0 ? <Cards entries={shelved} /> : <Placeholders />}
        </div>
      )}

      {own.length + shelved.length === 0 && !shelf.loading && (
        <EmptyState
          icon={<SearchIcon />}
          title={t('marketplace.library.no_results.title')}
          description={t('marketplace.library.no_results.description')}
        />
      )}
    </section>
  );
}

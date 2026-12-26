import { Segmented } from '@mue/ui/segmented';
import { Skeleton } from '@mue/ui/skeleton';
import { CompassIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { matchesText } from '@/utils/values/matches-text';
import { times } from '@/utils/values/times';

import { NoMatches } from '@/features/marketplace/components/states/no-matches';
import { useBuiltInEntries, type GalleryEntry } from '@/features/widgets/gallery/entries/entries';
import { useLibraryEntries } from '@/features/widgets/gallery/entries/library-entries';
import { useShelfEntries } from '@/features/widgets/gallery/entries/newest-entries';
import { GalleryCard } from '@/features/widgets/gallery/entries/widget-card';
import { WIDGET_CATEGORIES } from '@/features/widgets/registry/define-widget';

const FILTERS = ['all', ...WIDGET_CATEGORIES] as const;
const SHOWN = 8;

const grid =
  'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(170px,calc(50%-4px)),1fr))] gap-2 p-0';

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
      {times(SHOWN).map((index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-[12px] bg-card p-2 ring-1 ring-border"
        >
          <Skeleton className="h-24" />
          <Skeleton className="ms-1.5 mb-3 h-3.5 w-1/2" />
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
  const [expanded, setExpanded] = useState(false);

  const matching = (entries: GalleryEntry[]) => {
    return entries.filter(({ name, about, keywords, category }) => {
      const inFilter = filter === 'all' || category === filter;

      return inFilter && matchesText(query, name, about, keywords);
    });
  };

  const onShelf = new Set(shelf.entries.map(({ id }) => id));
  const own = matching([...builtIn, ...library].filter(({ id }) => !onShelf.has(id)));
  const shelved = matching(shelf.entries);

  const browsing = filter === 'all' && !query.trim();
  const collapses = browsing && shelved.length > SHOWN;
  const visible = collapses && !expanded ? shelved.slice(0, SHOWN) : shelved;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="sr-only">{t('widgets.settings.add')}</h2>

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
            title={t('marketplace.shelf.widgets')}
            action={
              <Button
                onClick={() => navigate('/discover/widgets')}
                icon={<CompassIcon />}
                label={t('app.tabs.discover')}
              />
            }
          />

          {shelved.length > 0 ? <Cards entries={visible} /> : <Placeholders />}

          {collapses && (
            <div className="flex justify-center">
              <Button
                onClick={() => setExpanded(!expanded)}
                label={
                  expanded
                    ? t('widgets.settings.fewer')
                    : t('widgets.settings.more_chips', { count: shelved.length - SHOWN })
                }
              />
            </div>
          )}
        </div>
      )}

      {own.length + shelved.length === 0 && !shelf.loading && <NoMatches query={query} />}
    </section>
  );
}

import { Segmented } from '@mue/ui/segmented';
import { CompassIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { WIDGET_CATEGORIES } from '@/features/widgets/define';
import { useBuiltInEntries } from '@/features/widgets/gallery/entries';
import { useLibraryEntries } from '@/features/widgets/gallery/library-entries';
import { GalleryCard } from '@/features/widgets/gallery/widget-card';

const FILTERS = ['all', ...WIDGET_CATEGORIES] as const;

export function Gallery() {
  const t = useT();
  const builtIn = useBuiltInEntries();
  const library = useLibraryEntries();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');

  const title = t('widgets.settings.add');

  const entries = [...builtIn, ...library].filter(({ category }) => {
    return filter === 'all' || category === filter;
  });

  return (
    <section className="flex flex-col gap-3">
      <Group
        title={title}
        action={
          <Segmented
            label={title}
            value={filter}
            onChange={setFilter}
            options={FILTERS.map((value) => ({
              value,
              label: t(`widgets.settings.filters.${value}`),
            }))}
          />
        }
      />

      <ul className="m-0 grid list-none grid-cols-3 max-md:grid-cols-2 gap-3 p-0">
        {entries.map((entry) => (
          <GalleryCard key={entry.id} {...entry} />
        ))}
      </ul>

      <Group>
        <Row
          icon={<CompassIcon />}
          title={t('widgets.settings.discover')}
          onClick={() => navigate('/discover/widgets')}
        />
      </Group>
    </section>
  );
}

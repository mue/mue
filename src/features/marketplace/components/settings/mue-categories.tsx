import { useQuery } from '@tanstack/react-query';

import { Row } from '@/components/settings/row';
import { API_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { times } from '@/utils/values/times';
import { toggled } from '@/utils/values/toggled';

import { categoriesQuery } from '@/features/marketplace/api/categories';
import {
  PictureTile,
  pictureTiles,
  TileImage,
  TileSkeleton,
} from '@/features/marketplace/components/settings/picture-tile';

const DAY = 24 * 60 * 60 * 1000;

function Cover({ category }: { category: string }) {
  const offline = useOffline();

  const { data } = useQuery({
    queryKey: ['images', 'category-cover', category],
    queryFn: ({ signal }) => {
      const query = new URLSearchParams({ categories: category, quality: 'datasaver' });

      return fetchJSON<{ file: string }>(`${API_URL}/images/random?${query}`, {
        signal,
        headers: { accept: 'application/json, image/webp' },
      });
    },
    staleTime: DAY,
    enabled: !offline,
  });

  return <TileImage src={data?.file} />;
}

type Props = { title: string; value: string; onChange: (value: string) => void };

export function MueCategories({ title, value, onChange }: Props) {
  const t = useT();

  const { data: categories, isError } = useQuery(categoriesQuery);

  const stored = value.split(',');
  const names = (categories ?? []).map(({ name }) => name);
  const picked = names.filter((name) => stored.includes(name));
  const chosen = picked.length ? picked : names;

  const toggle = (name: string) => {
    const next = toggled(chosen, name);

    if (next.length) {
      onChange(next.length === names.length ? '' : next.join(','));
    }
  };

  if (isError) {
    return null;
  }

  return (
    <Row stacked title={title}>
      <div role="group" aria-label={title} className={pictureTiles}>
        {!categories && times(4).map((index) => <TileSkeleton key={index} />)}

        {categories?.map(({ name, count }) => {
          const on = chosen.includes(name);

          return (
            <PictureTile
              key={name}
              name={name.charAt(0).toUpperCase() + name.slice(1)}
              note={
                count === undefined
                  ? undefined
                  : t('background.settings.source.photo_count', { count })
              }
              on={on}
              dimmed={!on}
              onClick={() => toggle(name)}
            >
              <Cover category={name} />
            </PictureTile>
          );
        })}
      </div>
    </Row>
  );
}

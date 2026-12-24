import { Skeleton } from '@mue/ui/skeleton';
import { useState } from 'react';

import { cardGrid } from '@/components/classes';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { Items } from '@/features/marketplace/components/items';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useSuggestedPacks } from '@/features/marketplace/hooks/use-suggested-packs';
import { packName } from '@/features/marketplace/library';

const FEW = 4;

function Placeholders() {
  return (
    <div aria-hidden className={cardGrid}>
      {Array.from({ length: FEW }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-[12px] ring-1 ring-border">
          <Skeleton className="aspect-[4/3] rounded-none" />

          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SuggestedPacks({ category }: { category: 'quote_packs' | 'photo_packs' }) {
  const t = useT();
  const addPack = useAddPack();

  const [all, setAll] = useState(false);
  const [query, setQuery] = useState('');

  const { packs, loading } = useSuggestedPacks(category, all);

  if (!packs.length && !loading) {
    return null;
  }

  const needle = query.trim().toLowerCase();

  const found = packs.filter((item) => {
    return [packName(item), item.author].join(' ').toLowerCase().includes(needle);
  });

  return (
    <>
      <Group
        title={t(`marketplace.shelf.${category}`)}
        description={t('marketplace.shelf.title')}
        action={
          !all &&
          packs.length > FEW && (
            <Button onClick={() => setAll(true)} label={t('marketplace.shelf.show_all')} />
          )
        }
      />

      {all && (
        <SearchInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('marketplace.shelf.search_packs')}
        />
      )}

      {loading ? (
        <Placeholders />
      ) : (
        <Items
          items={all ? found : packs.slice(0, FEW)}
          onOpen={(item) => setSetupDialog({ kind: 'pack', item })}
          onInstall={addPack}
        />
      )}
    </>
  );
}

import { useState } from 'react';

import { cardGrid } from '@/components/classes';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { matchesText } from '@/utils/matches-text';

import { Items } from '@/features/marketplace/components/items';
import { NoMatches } from '@/features/marketplace/components/no-matches';
import { PackSkeletons } from '@/features/marketplace/components/pack-skeletons';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useSuggestedPacks } from '@/features/marketplace/hooks/use-suggested-packs';
import { packName } from '@/features/marketplace/library';

const FEW = 4;

export function SuggestedPacks({ category }: { category: 'quote_packs' | 'photo_packs' }) {
  const t = useT();
  const addPack = useAddPack();

  const [all, setAll] = useState(false);
  const [query, setQuery] = useState('');

  const { packs, loading } = useSuggestedPacks(category, all);

  if (!packs.length && !loading) {
    return null;
  }

  const found = packs.filter((item) => matchesText(query, packName(item), item.author));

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
        <PackSkeletons count={FEW} className={cardGrid} />
      ) : (
        <Items
          items={all ? found : packs.slice(0, FEW)}
          onOpen={(item) => setSetupDialog({ kind: 'pack', item })}
          onInstall={addPack}
        />
      )}

      {all && found.length === 0 && <NoMatches query={query} />}
    </>
  );
}
